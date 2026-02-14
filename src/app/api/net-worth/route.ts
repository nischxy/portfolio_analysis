import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    const db = getDb();

    // Current balances grouped by type
    const accounts = db
      .prepare(
        `SELECT a.*, pi.institution_name
         FROM accounts a
         JOIN plaid_items pi ON a.plaid_item_id = pi.id
         ORDER BY pi.institution_name, a.name`
      )
      .all() as Array<{
      id: string;
      name: string;
      type: string;
      subtype: string;
      current_balance: number;
      institution_name: string;
    }>;

    const assets = accounts.filter((a) =>
      ["depository", "investment", "brokerage"].includes(a.type)
    );
    const liabilities = accounts.filter((a) =>
      ["credit", "loan"].includes(a.type)
    );

    const totalAssets = assets.reduce(
      (sum, a) => sum + (a.current_balance || 0),
      0
    );
    const totalLiabilities = liabilities.reduce(
      (sum, a) => sum + Math.abs(a.current_balance || 0),
      0
    );

    // Net worth history (last 90 days)
    const history = db
      .prepare(
        `SELECT net_worth, total_assets, total_liabilities, recorded_at
         FROM net_worth_snapshots
         ORDER BY recorded_at DESC
         LIMIT 90`
      )
      .all();

    return NextResponse.json({
      net_worth: totalAssets - totalLiabilities,
      total_assets: totalAssets,
      total_liabilities: totalLiabilities,
      assets,
      liabilities,
      history: (history as Array<Record<string, unknown>>).reverse(),
    });
  } catch (error: unknown) {
    console.error("Error fetching net worth:", error);
    const message =
      error instanceof Error ? error.message : "Failed to fetch net worth";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
