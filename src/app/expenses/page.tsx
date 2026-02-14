"use client";

import { useEffect, useState, useCallback } from "react";
import ExpenseChart from "@/components/ExpenseChart";
import {
  formatCurrency,
  formatDate,
  getCurrentMonth,
  getMonthLabel,
  formatCategory,
  getCategoryColor,
} from "@/lib/utils";

interface Transaction {
  id: string;
  name: string;
  merchant_name: string | null;
  amount: number;
  category: string;
  subcategory: string | null;
  date: string;
  pending: number;
  account_name: string;
  institution_name: string;
}

interface CategorySummary {
  category: string;
  total: number;
  count: number;
}

interface TransactionData {
  transactions: Transaction[];
  category_summary: CategorySummary[];
  monthly_total: number;
}

export default function ExpensesPage() {
  const [data, setData] = useState<TransactionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [month, setMonth] = useState(getCurrentMonth());
  const [chartView, setChartView] = useState<"pie" | "bar">("bar");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const params = new URLSearchParams({ month });
      if (selectedCategory) params.set("category", selectedCategory);
      const res = await fetch(`/api/transactions?${params}`);
      const json = await res.json();
      setData(json);
    } catch (err) {
      console.error("Failed to fetch transactions:", err);
    }
    setLoading(false);
  }, [month, selectedCategory]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      await fetch("/api/transactions/sync", { method: "POST" });
      await fetchData();
    } catch (err) {
      console.error("Sync failed:", err);
    }
    setSyncing(false);
  };

  const navigateMonth = (delta: number) => {
    const [y, m] = month.split("-").map(Number);
    const d = new Date(y, m - 1 + delta);
    setMonth(
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
    );
    setSelectedCategory(null);
  };

  const hasTransactions = data && data.transactions.length > 0;

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Expenses</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Track spending on your Capital One credit card
          </p>
        </div>
        <button
          onClick={handleSync}
          disabled={syncing}
          className="flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors hover:bg-zinc-700 disabled:opacity-50"
        >
          {syncing ? (
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-zinc-400 border-t-transparent" />
          ) : (
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          )}
          Sync Transactions
        </button>
      </div>

      {/* Month Selector */}
      <div className="mt-6 flex items-center gap-4">
        <button
          onClick={() => navigateMonth(-1)}
          className="rounded-lg border border-zinc-700 p-2 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
        >
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h2 className="text-lg font-semibold">{getMonthLabel(month)}</h2>
        <button
          onClick={() => navigateMonth(1)}
          className="rounded-lg border border-zinc-700 p-2 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
        >
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
        <div className="ml-auto flex items-center gap-1 rounded-lg border border-zinc-700 p-1">
          <button
            onClick={() => setChartView("bar")}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              chartView === "bar"
                ? "bg-zinc-700 text-white"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Bar
          </button>
          <button
            onClick={() => setChartView("pie")}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              chartView === "pie"
                ? "bg-zinc-700 text-white"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Pie
          </button>
        </div>
      </div>

      {loading ? (
        <div className="mt-16 flex justify-center">
          <span className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
        </div>
      ) : !hasTransactions && !data?.category_summary.length ? (
        /* Empty state */
        <div className="mt-16 flex flex-col items-center text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-zinc-800">
            <svg className="h-10 w-10 text-zinc-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" />
            </svg>
          </div>
          <h2 className="mt-4 text-lg font-semibold">No expenses yet</h2>
          <p className="mt-2 max-w-sm text-sm text-zinc-500">
            Connect your Capital One credit card and sync transactions to start
            tracking your expenses.
          </p>
        </div>
      ) : (
        <>
          {/* Monthly total */}
          <div className="mt-6 rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-zinc-500">
                  Total Spending &mdash; {getMonthLabel(month)}
                </p>
                <p className="mt-2 text-3xl font-bold tracking-tight text-orange-400">
                  {formatCurrency(data?.monthly_total || 0)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-zinc-500">Categories</p>
                <p className="mt-2 text-3xl font-bold tracking-tight text-zinc-300">
                  {data?.category_summary.length || 0}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-5 gap-6">
            {/* Chart + Categories */}
            <div className="col-span-3 space-y-6">
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
                <h3 className="mb-4 text-sm font-semibold text-zinc-400">
                  Spending by Category
                </h3>
                <ExpenseChart
                  categories={data?.category_summary || []}
                  view={chartView}
                />
              </div>

              {/* Category pills */}
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setSelectedCategory(null)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                    !selectedCategory
                      ? "bg-zinc-700 text-white"
                      : "bg-zinc-800/50 text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  All
                </button>
                {data?.category_summary.map((cat) => (
                  <button
                    key={cat.category}
                    onClick={() => setSelectedCategory(cat.category)}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                      selectedCategory === cat.category
                        ? "bg-zinc-700 text-white"
                        : "bg-zinc-800/50 text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <span
                      className="inline-block h-2 w-2 rounded-full"
                      style={{ backgroundColor: getCategoryColor(cat.category) }}
                    />
                    {formatCategory(cat.category)}
                  </button>
                ))}
              </div>
            </div>

            {/* Transaction list */}
            <div className="col-span-2 rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
              <h3 className="mb-4 text-sm font-semibold text-zinc-400">
                Transactions
                {selectedCategory && (
                  <span className="ml-2 text-zinc-500">
                    &middot; {formatCategory(selectedCategory)}
                  </span>
                )}
              </h3>
              <div className="max-h-[500px] space-y-2 overflow-y-auto pr-1">
                {data?.transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between rounded-lg bg-zinc-800/50 px-3 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {tx.merchant_name || tx.name}
                        {tx.pending ? (
                          <span className="ml-2 text-xs text-yellow-500">
                            pending
                          </span>
                        ) : null}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {formatDate(tx.date)} &middot;{" "}
                        {formatCategory(tx.category)}
                      </p>
                    </div>
                    <p
                      className={`ml-3 text-sm font-semibold ${
                        tx.amount > 0 ? "text-orange-400" : "text-emerald-400"
                      }`}
                    >
                      {tx.amount > 0 ? "-" : "+"}
                      {formatCurrency(Math.abs(tx.amount))}
                    </p>
                  </div>
                ))}
                {data?.transactions.length === 0 && (
                  <p className="py-8 text-center text-sm text-zinc-500">
                    No transactions for this period
                  </p>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
