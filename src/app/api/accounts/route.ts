import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    const db = getDb();

    const accounts = db
      .prepare(
        `SELECT a.*, pi.institution_name
         FROM accounts a
         JOIN plaid_items pi ON a.plaid_item_id = pi.id
         ORDER BY pi.institution_name, a.name`
      )
      .all();

    return NextResponse.json({ accounts });
  } catch (error: unknown) {
    console.error("Error fetching accounts:", error);
    const message = error instanceof Error ? error.message : "Failed to fetch accounts";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
