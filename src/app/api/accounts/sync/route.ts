import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { plaidClient } from "@/lib/plaid";

export async function POST() {
  try {
    const db = getDb();
    const items = db.prepare("SELECT * FROM plaid_items").all() as Array<{
      id: string;
      access_token: string;
      institution_name: string;
    }>;

    for (const item of items) {
      // Sync account balances
      const accountsResponse = await plaidClient.accountsGet({
        access_token: item.access_token,
      });

      for (const account of accountsResponse.data.accounts) {
        db.prepare(
          `UPDATE accounts SET current_balance = ?, available_balance = ?, updated_at = datetime('now')
           WHERE id = ?`
        ).run(account.balances.current, account.balances.available, account.account_id);

        // Record balance snapshot
        db.prepare(
          `INSERT INTO balance_history (account_id, balance, recorded_at)
           VALUES (?, ?, datetime('now'))`
        ).run(account.account_id, account.balances.current);
      }
    }

    // Calculate and store net worth snapshot
    const assets = db
      .prepare(
        `SELECT COALESCE(SUM(current_balance), 0) as total
         FROM accounts WHERE type IN ('depository', 'investment', 'brokerage')`
      )
      .get() as { total: number };

    const liabilities = db
      .prepare(
        `SELECT COALESCE(SUM(ABS(current_balance)), 0) as total
         FROM accounts WHERE type IN ('credit', 'loan')`
      )
      .get() as { total: number };

    const netWorth = assets.total - liabilities.total;

    db.prepare(
      `INSERT INTO net_worth_snapshots (total_assets, total_liabilities, net_worth, recorded_at)
       VALUES (?, ?, ?, datetime('now'))`
    ).run(assets.total, liabilities.total, netWorth);

    return NextResponse.json({
      success: true,
      net_worth: netWorth,
      total_assets: assets.total,
      total_liabilities: liabilities.total,
    });
  } catch (error: unknown) {
    console.error("Error syncing accounts:", error);
    const message = error instanceof Error ? error.message : "Failed to sync accounts";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
