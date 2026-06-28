"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { seedDefaultCategories } from "@/lib/categories";
import Sidebar from "./sidebar";
import DashboardView from "./dashboard-view";
import TransactionsView from "./transactions-view";
import CategoriesView from "./categories-view";

export type AppView = "dashboard" | "transactions" | "categories";

export default function AppShell() {
  const { user } = useAuth();
  const [view, setView] = useState<AppView>("dashboard");
  const [seeded, setSeeded] = useState(false);

  useEffect(() => {
    if (user && !seeded) {
      seedDefaultCategories(user.id).then(() => setSeeded(true));
    }
  }, [user, seeded]);

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      <Sidebar view={view} onViewChange={setView} />
      <main className="flex-1 overflow-y-auto">
        {view === "dashboard" && <DashboardView />}
        {view === "transactions" && <TransactionsView />}
        {view === "categories" && <CategoriesView />}
      </main>
    </div>
  );
}
