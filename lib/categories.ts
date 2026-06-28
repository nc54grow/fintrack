import { supabase, Category } from "./supabase";

const DEFAULT_CATEGORIES = [
  {
    name: "Salary",
    type: "income" as const,
    color: "#10b981",
    icon: "briefcase",
  },
  {
    name: "Freelance",
    type: "income" as const,
    color: "#3b82f6",
    icon: "laptop",
  },
  {
    name: "Investment",
    type: "income" as const,
    color: "#8b5cf6",
    icon: "trending-up",
  },
  {
    name: "Other Income",
    type: "income" as const,
    color: "#06b6d4",
    icon: "plus-circle",
  },
  {
    name: "Food & Dining",
    type: "expense" as const,
    color: "#f59e0b",
    icon: "utensils",
  },
  {
    name: "Transport",
    type: "expense" as const,
    color: "#ef4444",
    icon: "car",
  },
  { name: "Housing", type: "expense" as const, color: "#f97316", icon: "home" },
  {
    name: "Healthcare",
    type: "expense" as const,
    color: "#ec4899",
    icon: "heart",
  },
  {
    name: "Entertainment",
    type: "expense" as const,
    color: "#a855f7",
    icon: "film",
  },
  {
    name: "Shopping",
    type: "expense" as const,
    color: "#14b8a6",
    icon: "shopping-bag",
  },
  {
    name: "Education",
    type: "expense" as const,
    color: "#6366f1",
    icon: "book",
  },
  {
    name: "Other Expense",
    type: "expense" as const,
    color: "#64748b",
    icon: "tag",
  },
];

export async function seedDefaultCategories(userId: string) {
  const { data: existing } = await supabase
    .from("categories")
    .select("id")
    .eq("user_id", userId)
    .limit(1);

  if (existing && existing.length > 0) return;

  await supabase
    .from("categories")
    .upsert(DEFAULT_CATEGORIES, { onConflict: "user_id,name,type" });
}

export async function getCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("name");

  if (error) throw error;
  return data ?? [];
}
