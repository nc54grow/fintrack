import { supabase, Transaction } from "./supabase";
import { startOfMonth, endOfMonth, format } from "date-fns";

export interface TransactionInput {
  amount: number;
  type: "income" | "expense";
  description?: string;
  category_id?: string;
  category_name?: string;
  date: string;
}

export async function getTransactions(filters?: {
  month?: Date;
  type?: "income" | "expense";
}): Promise<Transaction[]> {
  let query = supabase
    .from("transactions")
    .select("*")
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });

  if (filters?.month) {
    const start = format(startOfMonth(filters.month), "yyyy-MM-dd");
    const end = format(endOfMonth(filters.month), "yyyy-MM-dd");
    query = query.gte("date", start).lte("date", end);
  }

  if (filters?.type) {
    query = query.eq("type", filters.type);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function addTransaction(
  input: TransactionInput,
): Promise<Transaction> {
  const { data, error } = await supabase
    .from("transactions")
    .insert(input)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteTransaction(id: string): Promise<void> {
  const { error } = await supabase.from("transactions").delete().eq("id", id);
  if (error) throw error;
}

export interface MonthlySummary {
  month: string;
  income: number;
  expenses: number;
  net: number;
}

export async function getMonthlySummaries(
  months = 6,
): Promise<MonthlySummary[]> {
  const results: MonthlySummary[] = [];
  const now = new Date();

  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const start = format(startOfMonth(d), "yyyy-MM-dd");
    const end = format(endOfMonth(d), "yyyy-MM-dd");
    const label = format(d, "MMM yyyy");

    const { data } = await supabase
      .from("transactions")
      .select("amount, type")
      .gte("date", start)
      .lte("date", end);

    const income = (data ?? [])
      .filter((t) => t.type === "income")
      .reduce((s, t) => s + Number(t.amount), 0);
    const expenses = (data ?? [])
      .filter((t) => t.type === "expense")
      .reduce((s, t) => s + Number(t.amount), 0);

    results.push({ month: label, income, expenses, net: income - expenses });
  }

  return results;
}

export interface CategoryBreakdown {
  name: string;
  amount: number;
  color: string;
  count: number;
}

export async function getCategoryBreakdown(
  month: Date,
): Promise<CategoryBreakdown[]> {
  const start = format(startOfMonth(month), "yyyy-MM-dd");
  const end = format(endOfMonth(month), "yyyy-MM-dd");

  const { data, error } = await supabase
    .from("transactions")
    .select("amount, category_name, type")
    .eq("type", "expense")
    .gte("date", start)
    .lte("date", end);

  if (error) throw error;

  const map = new Map<string, { amount: number; count: number }>();
  for (const t of data ?? []) {
    const key = t.category_name ?? "Uncategorized";
    const existing = map.get(key) ?? { amount: 0, count: 0 };
    map.set(key, {
      amount: existing.amount + Number(t.amount),
      count: existing.count + 1,
    });
  }

  const colors = [
    "#ef4444",
    "#f59e0b",
    "#10b981",
    "#3b82f6",
    "#a855f7",
    "#ec4899",
    "#14b8a6",
    "#f97316",
    "#6366f1",
    "#64748b",
  ];
  return Array.from(map.entries())
    .sort((a, b) => b[1].amount - a[1].amount)
    .map(([name, { amount, count }], i) => ({
      name,
      amount,
      count,
      color: colors[i % colors.length],
    }));
}
