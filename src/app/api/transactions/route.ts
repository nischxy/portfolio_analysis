import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET(request: Request) {
  try {
    const db = getDb();
    const { searchParams } = new URL(request.url);

    const month = searchParams.get("month"); // YYYY-MM format
    const category = searchParams.get("category");

    let query = `
      SELECT t.*, a.name as account_name, pi.institution_name
      FROM transactions t
      JOIN accounts a ON t.account_id = a.id
      JOIN plaid_items pi ON a.plaid_item_id = pi.id
      WHERE 1=1
    `;
    const params: string[] = [];

    if (month) {
      query += ` AND t.date LIKE ? || '%'`;
      params.push(month);
    }

    if (category) {
      query += ` AND t.category = ?`;
      params.push(category);
    }

    query += ` ORDER BY t.date DESC, t.created_at DESC`;

    const transactions = db.prepare(query).all(...params);

    // Category summary
    let summaryQuery = `
      SELECT category, SUM(amount) as total, COUNT(*) as count
      FROM transactions
      WHERE amount > 0
    `;
    const summaryParams: string[] = [];

    if (month) {
      summaryQuery += ` AND date LIKE ? || '%'`;
      summaryParams.push(month);
    }

    summaryQuery += ` GROUP BY category ORDER BY total DESC`;

    const categorySummary = db.prepare(summaryQuery).all(...summaryParams);

    // Monthly total
    let totalQuery = `SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE amount > 0`;
    const totalParams: string[] = [];

    if (month) {
      totalQuery += ` AND date LIKE ? || '%'`;
      totalParams.push(month);
    }

    const monthlyTotal = db.prepare(totalQuery).get(...totalParams) as {
      total: number;
    };

    return NextResponse.json({
      transactions,
      category_summary: categorySummary,
      monthly_total: monthlyTotal.total,
    });
  } catch (error: unknown) {
    console.error("Error fetching transactions:", error);
    const message =
      error instanceof Error ? error.message : "Failed to fetch transactions";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
