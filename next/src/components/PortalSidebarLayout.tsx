"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Home, LogOut, Menu, RefreshCw, Search, X, type LucideIcon } from "lucide-react";

export interface SidebarNavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: string | number;
}

export interface SidebarNavGroup {
  group: string;
  items: SidebarNavItem[];
}

interface Props {
  portalName: string;
  portalBadge: string;
  userName: string;
  userSub?: string;
  groups: SidebarNavGroup[];
  activeId: string;
  onSelect: (id: string) => void;
  onRefresh?: () => void;
  loading?: boolean;
  onLogout: () => void;
  searchable?: boolean;
  headerRight?: ReactNode;
  children: ReactNode;
}

export default function PortalSidebarLayout({
  portalName,
  portalBadge,
  userName,
  userSub,
  groups,
  activeId,
  onSelect,
  onRefresh,
  loading,
  onLogout,
  searchable = false,
  headerRight,
  children,
}: Props) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [navSearch, setNavSearch] = useState("");

  const q = navSearch.trim().toLowerCase();
  const filteredGroups = groups
    .map((g) => ({
      ...g,
      items: g.items.filter((it) => !q || it.label.toLowerCase().includes(q) || g.group.toLowerCase().includes(q)),
    }))
    .filter((g) => g.items.length > 0);

  const activeItem = groups.flatMap((g) => g.items).find((i) => i.id === activeId);

  const SidebarBody = (
    <div className="flex h-full flex-col bg-[#0B1F3A] text-white">
      {/* Brand header */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/api/branding/logo/file"
            alt="VGMF Logo"
            className="h-9 w-9 shrink-0 rounded-xl border border-white/20 bg-white object-contain p-0.5"
          />
          <div className="min-w-0">
            <p className="truncate font-serif text-sm font-bold leading-tight text-white">{portalName}</p>
            <p className="truncate text-[10px] font-semibold uppercase tracking-widest text-[#E9D9A6]">{portalBadge}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close sidebar"
          className="rounded-lg p-1.5 text-[#E9D9A6] hover:bg-white/10 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Optional Sidebar Search */}
      {searchable && (
        <div className="border-b border-white/10 px-3 py-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#E9D9A6]/70" />
            <input
              type="text"
              value={navSearch}
              onChange={(e) => setNavSearch(e.target.value)}
              placeholder="Filter modules..."
              className="w-full rounded-lg border border-white/15 bg-white/10 py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-[#E9D9A6]/70 outline-none focus:border-gold/60 focus:bg-white/15"
            />
          </div>
        </div>
      )}

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
        {filteredGroups.map((g) => (
          <div key={g.group}>
            <p className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-[#E9D9A6]/70">
              {g.group}
            </p>
            <div className="space-y-0.5">
              {g.items.map((item) => {
                const Icon = item.icon;
                const active = item.id === activeId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelect(item.id);
                      setDrawerOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition ${
                      active
                        ? "bg-white text-[#0B1F3A] shadow-xs"
                        : "text-[#F3EAD0]/90 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className={`h-4 w-4 shrink-0 ${active ? "text-[#0B1F3A]" : "text-gold"}`} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge !== undefined && item.badge !== "" && (
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          active ? "bg-[#EFF6FF] text-[#0B1F3A]" : "bg-white/15 text-white"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom User & Sign Out */}
      <div className="border-t border-white/10 p-3">
        <div className="mb-2.5 rounded-xl bg-white/10 px-3 py-2">
          <p className="truncate text-xs font-bold text-white">{userName}</p>
          {userSub && <p className="truncate text-[10px] text-[#E9D9A6]">{userSub}</p>}
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600/90 px-3 py-2 text-xs font-bold text-white transition hover:bg-red-600"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#FBF8F1] text-slate-900">
      {/* Desktop Left Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-68 shrink-0 border-r border-slate-200 lg:block">
        {SidebarBody}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-[#081A31]/60 backdrop-blur-xs" onClick={() => setDrawerOpen(false)} />
          <div className="relative z-10 h-full w-72 max-w-[85vw] shadow-2xl">{SidebarBody}</div>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-ink lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate font-serif text-lg font-bold text-ink sm:text-xl">
                  {activeItem?.label || portalName}
                </h1>
                <p className="hidden text-[11px] text-slate-500 sm:block">
                  {portalName} · {userName}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {headerRight}
              {onRefresh && (
                <button
                  type="button"
                  onClick={onRefresh}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-burgundy hover:text-burgundy"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
                </button>
              )}
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-burgundy hover:text-burgundy"
              >
                <Home className="h-3.5 w-3.5" /> Site
              </Link>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-700"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign Out
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
