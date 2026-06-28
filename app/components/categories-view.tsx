"use client";

import { useEffect, useState, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { supabase, Category } from "@/lib/supabase";
import { getCategories } from "@/lib/categories";
import { Card, CardContent } from "@/components/ui/card";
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
import { Plus, Trash2, Tag, TrendingUp, TrendingDown } from "lucide-react";

const schema = z.object({
  name: z.string().min(1, "Name is required").max(50),
  type: z.enum(["income", "expense"]),
  color: z.string().min(1),
});

type FormValues = z.infer<typeof schema>;

const PRESET_COLORS = [
  "#10b981",
  "#3b82f6",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
  "#f97316",
  "#6366f1",
  "#64748b",
];

export default function CategoriesView() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { type: "expense", color: "#ef4444" },
  });

  const selectedColor = watch("color");
  const selectedType = watch("type");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const c = await getCategories();
      setCategories(c);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onSubmit = async (values: FormValues) => {
    setSubmitting(true);
    try {
      const { error } = await supabase.from("categories").insert({
        name: values.name,
        type: values.type,
        color: values.color,
        icon: "tag",
      });
      if (error) throw error;
      reset({ type: "expense", color: "#ef4444" });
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
      await supabase.from("categories").delete().eq("id", id);
      setCategories((prev) => prev.filter((c) => c.id !== id));
    } finally {
      setDeleting(null);
    }
  };

  const income = categories.filter((c) => c.type === "income");
  const expense = categories.filter((c) => c.type === "expense");

  return (
    <div className="p-8 space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Categories</h1>
          <p className="text-slate-500 mt-1">
            Organize your transactions by category
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2 h-10 px-5 rounded-xl shadow-sm">
              <Plus className="w-4 h-4" />
              New Category
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold text-slate-900">
                New Category
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                {(["expense", "income"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setValue("type", t)}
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
                <Label className="text-slate-700 font-medium">Name</Label>
                <Input
                  {...register("name")}
                  placeholder="e.g. Groceries"
                  className="h-11"
                />
                {errors.name && (
                  <p className="text-xs text-red-500">{errors.name.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label className="text-slate-700 font-medium">Color</Label>
                <div className="flex gap-2 flex-wrap">
                  {PRESET_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setValue("color", c)}
                      className={`w-8 h-8 rounded-lg transition-all ${selectedColor === c ? "ring-2 ring-offset-2 ring-slate-900 scale-110" : "hover:scale-105"}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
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
                  {submitting ? "Creating..." : "Create"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-20 bg-slate-100 rounded-2xl animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          <CategorySection
            title="Income"
            icon={TrendingUp}
            categories={income}
            onDelete={handleDelete}
            deleting={deleting}
            color="emerald"
          />
          <CategorySection
            title="Expenses"
            icon={TrendingDown}
            categories={expense}
            onDelete={handleDelete}
            deleting={deleting}
            color="red"
          />
        </div>
      )}
    </div>
  );
}

function CategorySection({
  title,
  icon: Icon,
  categories,
  onDelete,
  deleting,
  color,
}: {
  title: string;
  icon: React.ElementType;
  categories: Category[];
  onDelete: (id: string) => void;
  deleting: string | null;
  color: "emerald" | "red";
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Icon
          className={`w-4 h-4 ${color === "emerald" ? "text-emerald-600" : "text-red-500"}`}
        />
        <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wider">
          {title}
        </h2>
        <Badge variant="secondary" className="text-xs">
          {categories.length}
        </Badge>
      </div>
      {categories.length === 0 ? (
        <p className="text-sm text-slate-400">
          No {title.toLowerCase()} categories yet.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {categories.map((c) => (
            <Card key={c.id} className="shadow-sm border-slate-100 group">
              <CardContent className="p-4 flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: c.color + "20" }}
                >
                  <Tag className="w-4 h-4" style={{ color: c.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-800 truncate">
                    {c.name}
                  </p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <div
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: c.color }}
                    />
                    <span className="text-xs text-slate-400 capitalize">
                      {c.type}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => onDelete(c.id)}
                  disabled={deleting === c.id}
                  className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition-all opacity-0 group-hover:opacity-100"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
