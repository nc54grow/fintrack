"use client";

import { AppView } from "./app-shell";
import { useAuth } from "@/lib/auth-context";
import {
  TrendingUp,
  LayoutDashboard,
  ArrowLeftRight,
  Tag,
  LogOut,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SidebarProps {
  view: AppView;
  onViewChange: (v: AppView) => void;
}

const NAV = [
  { id: "dashboard" as AppView, label: "Dashboard", icon: LayoutDashboard },
  {
    id: "transactions" as AppView,
    label: "Transactions",
    icon: ArrowLeftRight,
  },
  { id: "categories" as AppView, label: "Categories", icon: Tag },
];

export default function Sidebar({ view, onViewChange }: SidebarProps) {
  const { user, signOut } = useAuth();

  return (
    <aside className="w-64 bg-slate-900 text-white flex flex-col h-full flex-shrink-0">
      {/* Logo */}
      <div className="px-6 py-6 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-emerald-500 rounded-xl flex items-center justify-center">
            <TrendingUp className="w-5 h-5 text-white" />
          </div>
          <span className="text-lg font-bold tracking-tight">FinTrack</span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => onViewChange(id)}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-150 group cursor-pointer",
              view === id
                ? "bg-emerald-600 text-white shadow-lg shadow-emerald-900/30"
                : "text-slate-400 hover:text-white",
              view !== id && "hover:bg-transparent",
            )}
          >
            <Icon className="w-4 h-4 flex-shrink-0" />
            <span className="flex-1 text-left">{label}</span>
            {view === id && <ChevronRight className="w-3 h-3 opacity-70" />}
          </button>
        ))}
      </nav>

      {/* User */}
      <div className="px-3 py-4 border-t border-white/10 space-y-3">
        <div className="px-4 py-3 rounded-xl bg-white/5 space-y-1">
          <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">
            Signed in as
          </p>
          <p className="text-sm text-slate-300 truncate">{user?.email}</p>
        </div>
        <button
          onClick={signOut}
          className="w-full flex items-center justify-start gap-3 text-slate-400 hover:text-red-400 hover:bg-red-500/10 px-6 py-3 rounded-lg transition-colors cursor-pointer text-sm font-medium"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
