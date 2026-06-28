"use client";

import { useEffect, useState, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format, subMonths, addMonths } from "date-fns";
import {
  getTransactions,
  addTransaction,
  deleteTransaction,
} from "@/lib/transactions";
import { getCategories } from "@/lib/categories";
import { Transaction, Category } from "@/lib/supabase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Search,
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

const schema = z.object({
  amount: z
    .string()
    .min(1, "Amount is required")
    .refine(
      (v) => !isNaN(Number(v)) && Number(v) > 0,
      "Must be a positive number",
    ),
  type: z.enum(["income", "expense"]),
  description: z.string().optional(),
  category_id: z.string().optional(),
  date: z.string().min(1, "Date is required"),
});

type FormValues = z.infer<typeof schema>;

export default function TransactionsView() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [month, setMonth] = useState(new Date());
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "income" | "expense">(
    "all",
  );
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { type: "expense", date: format(new Date(), "yyyy-MM-dd") },
  });

  const selectedType = watch("type");
  const selectedCategoryId = watch("category_id");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [t, c] = await Promise.all([
        getTransactions({ month }),
        getCategories(),
      ]);
      setTransactions(t);
      setCategories(c);
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    load();
  }, [load]);

  const filteredCategories = categories.filter((c) => c.type === selectedType);

  const filtered = transactions.filter((t) => {
    if (typeFilter !== "all" && t.type !== typeFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        (t.description ?? "").toLowerCase().includes(q) ||
        (t.category_name ?? "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const income = transactions
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + Number(t.amount), 0);
  const expenses = transactions
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + Number(t.amount), 0);

  const onSubmit = async (values: FormValues) => {
    setSubmitting(true);
    try {
      const cat = categories.find((c) => c.id === values.category_id);
      await addTransaction({
        amount: Number(values.amount),
        type: values.type,
        description: values.description || undefined,
        category_id: values.category_id || undefined,
        category_name: cat?.name,
        date: values.date,
      });
      reset({ type: "expense", date: format(new Date(), "yyyy-MM-dd") });
      setDialogOpen(false);
      await load();
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeleting(id);
    try {
      await deleteTransaction(id);
      setTransactions((prev) => prev.filter((t) => t.id !== id));
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="p-8 space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Transactions</h1>
          <p className="text-slate-500 mt-1">Manage your income and expenses</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2 h-10 px-5 rounded-xl shadow-sm">
              <Plus className="w-4 h-4" />
              Add Transaction
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold text-slate-900">
                New Transaction
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
              {/* Type toggle */}
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                {(["expense", "income"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setValue("type", t);
                      setValue("category_id", "");
                    }}
                    className={`py-2.5 rounded-lg text-sm font-semibold transition-all capitalize ${
                      selectedType === t
                        ? t === "income"
                          ? "bg-emerald-600 text-white shadow-sm"
                          : "bg-red-500 text-white shadow-sm"
                        : "text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div className="space-y-1">
                <Label className="text-slate-700 font-medium">Amount</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-medium">
                    ₹
                  </span>
                  <Input
                    {...register("amount")}
                    placeholder="0.00"
                    className="pl-7 h-11"
                    type="number"
                    step="0.01"
                    min="0.01"
                  />
                </div>
                {errors.amount && (
                  <p className="text-xs text-red-500">
                    {errors.amount.message}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <Label className="text-slate-700 font-medium">Category</Label>
                <Select
                  value={selectedCategoryId ?? ""}
                  onValueChange={(v) => setValue("category_id", v)}
                >
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredCategories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-slate-700 font-medium">
                  Description{" "}
                  <span className="text-slate-400 font-normal">(optional)</span>
                </Label>
                <Input
                  {...register("description")}
                  placeholder="Add a note..."
                  className="h-11"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-slate-700 font-medium">Date</Label>
                <Input {...register("date")} type="date" className="h-11" />
                {errors.date && (
                  <p className="text-xs text-red-500">{errors.date.message}</p>
                )}
              </div>

              <div className="flex gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1 h-11"
                  onClick={() => setDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 h-11 bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  {submitting ? "Adding..." : "Add Transaction"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Month nav + summary */}
      <div className="flex items-center justify-between bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
        <button
          onClick={() => setMonth(subMonths(month, 1))}
          className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-100 transition-colors"
        >
          <ChevronLeft className="w-5 h-5 text-slate-500" />
        </button>
        <div className="text-center">
          <p className="font-semibold text-slate-900">
            {format(month, "MMMM yyyy")}
          </p>
          <div className="flex gap-4 mt-1 justify-center">
            <span className="text-xs text-emerald-600 font-medium">
              +{formatCurrency(income)}
            </span>
            <span className="text-xs text-red-500 font-medium">
              -{formatCurrency(expenses)}
            </span>
            <span
              className={`text-xs font-semibold ${income - expenses >= 0 ? "text-emerald-700" : "text-red-600"}`}
            >
              Net: {formatCurrency(income - expenses)}
            </span>
          </div>
        </div>
        <button
          onClick={() => setMonth(addMonths(month, 1))}
          className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-100 transition-colors"
        >
          <ChevronRight className="w-5 h-5 text-slate-500" />
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Search transactions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-10 bg-white border-slate-200"
          />
        </div>
        <div className="flex gap-1 bg-white border border-slate-200 rounded-xl p-1">
          {(["all", "income", "expense"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setTypeFilter(f)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-all ${
                typeFilter === f
                  ? "bg-slate-900 text-white"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Transactions list */}
      <Card className="shadow-sm border-slate-100">
        <CardContent className="p-0">
          {loading ? (
            <div className="space-y-3 p-6">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-16 bg-slate-100 rounded-xl animate-pulse"
                />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-slate-400 font-medium">
                No transactions found
              </p>
              <p className="text-slate-300 text-sm mt-1">
                Try adjusting your filters or add a new transaction
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-50">
              {filtered.map((t) => (
                <TransactionItem
                  key={t.id}
                  transaction={t}
                  onDelete={handleDelete}
                  deleting={deleting === t.id}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function TransactionItem({
  transaction: t,
  onDelete,
  deleting,
}: {
  transaction: Transaction;
  onDelete: (id: string) => void;
  deleting: boolean;
}) {
  return (
    <div className="flex items-center gap-4 px-6 py-4 hover:bg-slate-50/70 transition-colors group">
      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${t.type === "income" ? "bg-emerald-100" : "bg-red-100"}`}
      >
        {t.type === "income" ? (
          <ArrowUpRight className="w-4 h-4 text-emerald-600" />
        ) : (
          <ArrowDownRight className="w-4 h-4 text-red-600" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-slate-800 truncate">
          {t.description || t.category_name || "Transaction"}
        </p>
        <div className="flex items-center gap-2 mt-0.5">
          {t.category_name && (
            <Badge
              variant="secondary"
              className="text-xs px-2 py-0 h-5 font-normal"
            >
              {t.category_name}
            </Badge>
          )}
          <span className="text-xs text-slate-400">
            {format(new Date(t.date + "T00:00:00"), "MMM d, yyyy")}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span
          className={`text-sm font-bold ${t.type === "income" ? "text-emerald-600" : "text-red-600"}`}
        >
          {t.type === "income" ? "+" : "-"}
          {formatCurrency(t.amount)}
        </span>
        <button
          onClick={() => onDelete(t.id)}
          disabled={deleting}
          className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition-all opacity-0 group-hover:opacity-100"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
