"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { formatCurrency } from "@/lib/utils";

interface HistoryPoint {
  net_worth: number;
  total_assets: number;
  total_liabilities: number;
  recorded_at: string;
}

interface NetWorthChartProps {
  history: HistoryPoint[];
}

export default function NetWorthChart({ history }: NetWorthChartProps) {
  if (history.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/50 text-zinc-500">
        Net worth history will appear here after syncing accounts
      </div>
    );
  }

  const data = history.map((h) => ({
    date: new Date(h.recorded_at).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    }),
    "Net Worth": h.net_worth,
    Assets: h.total_assets,
    Liabilities: h.total_liabilities,
  }));

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <defs>
            <linearGradient id="netWorthGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
          <XAxis dataKey="date" stroke="#71717a" fontSize={12} />
          <YAxis
            stroke="#71717a"
            fontSize={12}
            tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#18181b",
              border: "1px solid #27272a",
              borderRadius: "8px",
              color: "#fafafa",
            }}
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            formatter={(value: any) => [formatCurrency(Number(value))]}
          />
          <Area
            type="monotone"
            dataKey="Net Worth"
            stroke="#10b981"
            fill="url(#netWorthGrad)"
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
