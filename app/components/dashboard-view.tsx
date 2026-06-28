"use client";

import { useEffect, useState, useCallback } from "react";
import { format } from "date-fns";
import {
  getMonthlySummaries,
  getCategoryBreakdown,
  getTransactions,
  MonthlySummary,
  CategoryBreakdown,
} from "@/lib/transactions";
import { Transaction } from "@/lib/supabase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";

function formatCurrency(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(n);
}

export default function DashboardView() {
  const [summaries, setSummaries] = useState<MonthlySummary[]>([]);
  const [breakdown, setBreakdown] = useState<CategoryBreakdown[]>([]);
  const [recent, setRecent] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const now = new Date();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, b, r] = await Promise.all([
        getMonthlySummaries(6),
        getCategoryBreakdown(now),
        getTransactions({ month: now }),
      ]);
      setSummaries(s);
      setBreakdown(b);
      setRecent(r.slice(0, 5));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const current = summaries[summaries.length - 1];
  const prev = summaries[summaries.length - 2];

  const netChange =
    current && prev
      ? ((current.net - prev.net) / Math.max(Math.abs(prev.net), 1)) * 100
      : 0;
  const incomeChange =
    current && prev && prev.income > 0
      ? ((current.income - prev.income) / prev.income) * 100
      : 0;
  const expenseChange =
    current && prev && prev.expenses > 0
      ? ((current.expenses - prev.expenses) / prev.expenses) * 100
      : 0;

  if (loading) {
    return (
      <div className="p-8 space-y-6 animate-pulse">
        <div className="h-8 bg-slate-200 rounded-lg w-48" />
        <div className="grid grid-cols-3 gap-6">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-32 bg-slate-200 rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-6">
          <div className="h-72 bg-slate-200 rounded-2xl" />
          <div className="h-72 bg-slate-200 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500 mt-1">
          {format(now, "MMMM yyyy")} overview
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <StatCard
          title="Total Income"
          value={current?.income ?? 0}
          change={incomeChange}
          icon={TrendingUp}
          color="emerald"
        />
        <StatCard
          title="Total Expenses"
          value={current?.expenses ?? 0}
          change={expenseChange}
          icon={TrendingDown}
          color="red"
          invertChange
        />
        <StatCard
          title="Net Balance"
          value={current?.net ?? 0}
          change={netChange}
          icon={DollarSign}
          color={(current?.net ?? 0) >= 0 ? "emerald" : "red"}
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly bar chart */}
        <Card className="shadow-sm border-slate-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold text-slate-800 flex items-center gap-2">
              <Activity className="w-4 h-4 text-slate-400" />
              6-Month Overview
            </CardTitle>
          </CardHeader>
          <CardContent>
            {summaries.length === 0 ||
            summaries.every((s) => s.income === 0 && s.expenses === 0) ? (
              <EmptyChart message="No data yet. Add some transactions to see your trend." />
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={summaries} barGap={4} barCategoryGap="30%">
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) =>
                      `$${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`
                    }
                  />
                  <Tooltip
                    formatter={(value) =>
                      typeof value === "number"
                        ? formatCurrency(value)
                        : String(value)
                    }
                    contentStyle={{
                      borderRadius: 8,
                      border: "none",
                      boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
                      fontSize: 13,
                    }}
                  />
                  <Bar
                    dataKey="income"
                    fill="#10b981"
                    radius={[4, 4, 0, 0]}
                    name="Income"
                  />
                  <Bar
                    dataKey="expenses"
                    fill="#f87171"
                    radius={[4, 4, 0, 0]}
                    name="Expenses"
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Spending breakdown pie */}
        <Card className="shadow-sm border-slate-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold text-slate-800 flex items-center gap-2">
              <Activity className="w-4 h-4 text-slate-400" />
              Expenses by Category
            </CardTitle>
          </CardHeader>
          <CardContent>
            {breakdown.length === 0 ? (
              <EmptyChart message="No expense data for this month yet." />
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie
                    data={breakdown}
                    dataKey="amount"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={90}
                    paddingAngle={3}
                  >
                    {breakdown.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) =>
                      typeof value === "number"
                        ? formatCurrency(value)
                        : String(value)
                    }
                    contentStyle={{
                      borderRadius: 8,
                      border: "none",
                      boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
                      fontSize: 13,
                    }}
                  />
                  <Legend
                    iconType="circle"
                    iconSize={8}
                    formatter={(value) => (
                      <span className="text-slate-600 text-sm">{value}</span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent transactions */}
      <Card className="shadow-sm border-slate-100">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold text-slate-800">
            Recent Transactions
          </CardTitle>
        </CardHeader>
        <CardContent>
          {recent.length === 0 ? (
            <p className="text-slate-400 text-sm text-center py-8">
              No transactions this month. Start adding some!
            </p>
          ) : (
            <div className="divide-y divide-slate-50">
              {recent.map((t) => (
                <TransactionRow key={t.id} transaction={t} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({
  title,
  value,
  change,
  icon: Icon,
  color,
  invertChange,
}: {
  title: string;
  value: number;
  change: number;
  icon: React.ElementType;
  color: "emerald" | "red";
  invertChange?: boolean;
}) {
  const isPositive = invertChange ? change <= 0 : change >= 0;
  const colorMap = {
    emerald: {
      bg: "bg-emerald-50",
      icon: "text-emerald-600",
      iconBg: "bg-emerald-100",
      value: "text-emerald-700",
    },
    red: {
      bg: "bg-red-50",
      icon: "text-red-600",
      iconBg: "bg-red-100",
      value: "text-red-700",
    },
  };
  const c = colorMap[color];

  return (
    <Card className="shadow-sm border-slate-100 overflow-hidden">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-500">{title}</p>
            <p className="text-2xl font-bold text-slate-900">
              {formatCurrency(value)}
            </p>
          </div>
          <div
            className={`w-10 h-10 ${c.iconBg} rounded-xl flex items-center justify-center`}
          >
            <Icon className={`w-5 h-5 ${c.icon}`} />
          </div>
        </div>
        {change !== 0 && (
          <div className="flex items-center gap-1 mt-3">
            {isPositive ? (
              <ArrowUpRight className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <ArrowDownRight className="w-3.5 h-3.5 text-red-500" />
            )}
            <span
              className={`text-xs font-medium ${isPositive ? "text-emerald-600" : "text-red-600"}`}
            >
              {Math.abs(change).toFixed(1)}% vs last month
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function TransactionRow({ transaction: t }: { transaction: Transaction }) {
  return (
    <div className="flex items-center gap-4 py-3">
      <div
        className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${t.type === "income" ? "bg-emerald-100" : "bg-red-100"}`}
      >
        {t.type === "income" ? (
          <ArrowUpRight className="w-4 h-4 text-emerald-600" />
        ) : (
          <ArrowDownRight className="w-4 h-4 text-red-600" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-800 truncate">
          {t.description || t.category_name || "Transaction"}
        </p>
        <p className="text-xs text-slate-400">
          {t.category_name} ·{" "}
          {format(new Date(t.date + "T00:00:00"), "MMM d, yyyy")}
        </p>
      </div>
      <span
        className={`text-sm font-semibold ${t.type === "income" ? "text-emerald-600" : "text-red-600"}`}
      >
        {t.type === "income" ? "+" : "-"}
        {formatCurrency(t.amount)}
      </span>
    </div>
  );
}

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="flex items-center justify-center h-[240px]">
      <p className="text-sm text-slate-400 text-center max-w-xs">{message}</p>
    </div>
  );
}
