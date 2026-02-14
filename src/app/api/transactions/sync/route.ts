import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { plaidClient } from "@/lib/plaid";

export async function POST() {
  try {
    const db = getDb();

    // Get all credit card accounts (Capital One for expense tracking)
    const creditItems = db
      .prepare(
        `SELECT DISTINCT pi.id, pi.access_token, pi.institution_name
         FROM plaid_items pi
         JOIN accounts a ON a.plaid_item_id = pi.id
         WHERE a.type = 'credit'`
      )
      .all() as Array<{
      id: string;
      access_token: string;
      institution_name: string;
    }>;

    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    let totalSynced = 0;

    for (const item of creditItems) {
      const response = await plaidClient.transactionsGet({
        access_token: item.access_token,
        start_date: thirtyDaysAgo.toISOString().split("T")[0],
        end_date: now.toISOString().split("T")[0],
      });

      for (const tx of response.data.transactions) {
        db.prepare(
          `INSERT OR REPLACE INTO transactions (id, account_id, name, merchant_name, amount, category, subcategory, date, pending)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          tx.transaction_id,
          tx.account_id,
          tx.name,
          tx.merchant_name,
          tx.amount,
          tx.personal_finance_category?.primary || tx.category?.[0] || "Other",
          tx.personal_finance_category?.detailed ||
            tx.category?.[1] ||
            null,
          tx.date,
          tx.pending ? 1 : 0
        );
        totalSynced++;
      }
    }

    return NextResponse.json({ success: true, synced: totalSynced });
  } catch (error: unknown) {
    console.error("Error syncing transactions:", error);
    const message =
      error instanceof Error ? error.message : "Failed to sync transactions";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
