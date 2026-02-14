import { NextResponse } from "next/server";
import { plaidClient } from "@/lib/plaid";
import { getDb } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const { public_token, institution } = await request.json();

    const exchangeResponse = await plaidClient.itemPublicTokenExchange({
      public_token,
    });

    const { access_token, item_id } = exchangeResponse.data;
    const db = getDb();

    db.prepare(
      `INSERT OR REPLACE INTO plaid_items (id, access_token, institution_id, institution_name, updated_at)
       VALUES (?, ?, ?, ?, datetime('now'))`
    ).run(item_id, access_token, institution?.institution_id, institution?.name || "Unknown");

    // Immediately sync accounts
    const accountsResponse = await plaidClient.accountsGet({ access_token });

    for (const account of accountsResponse.data.accounts) {
      db.prepare(
        `INSERT OR REPLACE INTO accounts (id, plaid_item_id, name, official_name, type, subtype, mask, current_balance, available_balance, currency, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
      ).run(
        account.account_id,
        item_id,
        account.name,
        account.official_name,
        account.type,
        account.subtype,
        account.mask,
        account.balances.current,
        account.balances.available,
        account.balances.iso_currency_code || "USD"
      );
    }

    return NextResponse.json({ success: true, item_id });
  } catch (error: unknown) {
    console.error("Error exchanging token:", error);
    const message = error instanceof Error ? error.message : "Failed to exchange token";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
