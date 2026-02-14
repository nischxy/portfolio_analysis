"use client";

import { useEffect, useState, useCallback } from "react";
import PlaidLinkButton from "@/components/PlaidLink";
import NetWorthChart from "@/components/NetWorthChart";
import { formatCurrency } from "@/lib/utils";

interface Account {
  id: string;
  name: string;
  type: string;
  subtype: string;
  current_balance: number;
  institution_name: string;
}

interface NetWorthData {
  net_worth: number;
  total_assets: number;
  total_liabilities: number;
  assets: Account[];
  liabilities: Account[];
  history: Array<{
    net_worth: number;
    total_assets: number;
    total_liabilities: number;
    recorded_at: string;
  }>;
}

export default function NetWorthPage() {
  const [data, setData] = useState<NetWorthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch("/api/net-worth");
      const json = await res.json();
      setData(json);
    } catch (err) {
      console.error("Failed to fetch net worth:", err);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      await fetch("/api/accounts/sync", { method: "POST" });
      await fetchData();
    } catch (err) {
      console.error("Sync failed:", err);
    }
    setSyncing(false);
  };

  const hasAccounts = data && (data.assets.length > 0 || data.liabilities.length > 0);

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Net Worth</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Assets minus liabilities across all connected accounts
          </p>
        </div>
        <div className="flex items-center gap-3">
          {hasAccounts && (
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
              Sync
            </button>
          )}
          <PlaidLinkButton onSuccess={fetchData} />
        </div>
      </div>

      {loading ? (
        <div className="mt-16 flex justify-center">
          <span className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
        </div>
      ) : !hasAccounts ? (
        /* Empty state */
        <div className="mt-16 flex flex-col items-center text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-zinc-800">
            <svg className="h-10 w-10 text-zinc-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
            </svg>
          </div>
          <h2 className="mt-4 text-lg font-semibold">No accounts connected</h2>
          <p className="mt-2 max-w-sm text-sm text-zinc-500">
            Connect your bank accounts, credit cards, and investment accounts to
            start tracking your net worth automatically.
          </p>
        </div>
      ) : (
        <>
          {/* Summary cards */}
          <div className="mt-8 grid grid-cols-3 gap-4">
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
              <p className="text-sm font-medium text-zinc-500">Net Worth</p>
              <p className={`mt-2 text-3xl font-bold tracking-tight ${(data?.net_worth || 0) >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                {formatCurrency(data?.net_worth || 0)}
              </p>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
              <p className="text-sm font-medium text-zinc-500">Total Assets</p>
              <p className="mt-2 text-3xl font-bold tracking-tight text-emerald-400">
                {formatCurrency(data?.total_assets || 0)}
              </p>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
              <p className="text-sm font-medium text-zinc-500">Total Liabilities</p>
              <p className="mt-2 text-3xl font-bold tracking-tight text-red-400">
                {formatCurrency(data?.total_liabilities || 0)}
              </p>
            </div>
          </div>

          {/* Net Worth Chart */}
          <div className="mt-8 rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
            <h2 className="mb-4 text-lg font-semibold">Net Worth Over Time</h2>
            <NetWorthChart history={data?.history || []} />
          </div>

          {/* Account breakdown */}
          <div className="mt-8 grid grid-cols-2 gap-6">
            {/* Assets */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
              <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-500" />
                Assets
              </h2>
              <div className="space-y-3">
                {data?.assets.map((account) => (
                  <div
                    key={account.id}
                    className="flex items-center justify-between rounded-lg bg-zinc-800/50 px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium">{account.name}</p>
                      <p className="text-xs text-zinc-500">
                        {account.institution_name} &middot;{" "}
                        {account.subtype || account.type}
                      </p>
                    </div>
                    <p className="text-sm font-semibold text-emerald-400">
                      {formatCurrency(account.current_balance || 0)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Liabilities */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
              <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-red-500" />
                Liabilities
              </h2>
              <div className="space-y-3">
                {data?.liabilities && data.liabilities.length > 0 ? (
                  data.liabilities.map((account) => (
                    <div
                      key={account.id}
                      className="flex items-center justify-between rounded-lg bg-zinc-800/50 px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-medium">{account.name}</p>
                        <p className="text-xs text-zinc-500">
                          {account.institution_name} &middot;{" "}
                          {account.subtype || account.type}
                        </p>
                      </div>
                      <p className="text-sm font-semibold text-red-400">
                        {formatCurrency(Math.abs(account.current_balance || 0))}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-zinc-500">No liabilities found</p>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
