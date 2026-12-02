"use client";

import { useState, ReactNode } from "react";
import Link from "next/link";
import { Menu, X, LogOut, RefreshCw, ExternalLink } from "lucide-react";
import { PortalUser, displayName } from "./PortalAuthHelper";

export interface PortalNavItem {
  id: string;
  label: string;
  icon: ReactNode;
  badge?: number | string;
  group?: string;
  href?: string;
  indent?: boolean;
}

interface PortalShellProps {
  portalTitle: string;
  portalBadge: string;
  user: PortalUser | null;
  navItems: PortalNavItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  onRefresh?: () => void;
  refreshing?: boolean;
  onSignOut?: () => void;
  classicHref?: string;
  headerRight?: ReactNode;
  children: ReactNode;
}

export default function PortalShell({
  portalTitle,
  portalBadge,
  user,
  navItems,
  activeTab,
  onSelectTab,
  onRefresh,
  refreshing,
  onSignOut,
  classicHref,
  headerRight,
  children,
}: PortalShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [navFilter, setNavFilter] = useState("");

  const filteredNavItems = navFilter.trim()
    ? navItems.filter((n) => n.label.toLowerCase().includes(navFilter.trim().toLowerCase()) || (n.group || "").toLowerCase().includes(navFilter.trim().toLowerCase()))
    : navItems;
  const groups = Array.from(new Set(filteredNavItems.map((n) => n.group || "Navigation")));

  function renderNavList(closeOnClick: boolean) {
    return (
      <>
      <div className="px-3 pt-3">
        {navItems.length > 12 && (
          <input
            type="text"
            value={navFilter}
            onChange={(e) => setNavFilter(e.target.value)}
            placeholder="Filter modules..."
            className="w-full rounded-xl border border-[#CBD5E1] bg-[#FAFBFC] px-3 py-1.5 text-xs text-[#0F172A] focus:border-[#0F766E] focus:bg-white focus:outline-none"
          />
        )}
      </div>
      <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-3">
        {groups.map((grp) => {
          const items = filteredNavItems.filter((n) => (n.group || "Navigation") === grp);
          return (
            <div key={grp}>
              {groups.length > 1 && (
                <p className="mb-1.5 px-2.5 text-[10px] font-extrabold uppercase tracking-wider text-[#64748B]">
                  {grp}
                </p>
              )}
              <div className="space-y-1">
                {items.map((item) => {
                  const active = activeTab === item.id;
                  const cls = `flex w-full items-center justify-between gap-2.5 rounded-xl ${item.indent ? "pl-7 pr-3" : "px-3"} py-2.5 text-left text-xs font-bold transition ${
                    active
                      ? "bg-[#0F766E] text-white shadow-xs"
                      : "text-[#334155] hover:bg-[#ECFDF5] hover:text-[#0F766E]"
                  }`;
                  if (item.href) {
                    return (
                      <a
                        key={item.id}
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => { if (closeOnClick) setDrawerOpen(false); }}
                        className={cls}
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <span className="shrink-0">{item.icon}</span>
                          <span className="truncate">{item.label}</span>
                        </span>
                        <ExternalLink className="h-3 w-3 shrink-0 opacity-70" />
                      </a>
                    );
                  }
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectTab(item.id);
                        if (closeOnClick) setDrawerOpen(false);
                      }}
                      className={cls}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <span className="shrink-0">{item.icon}</span>
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.badge !== undefined && item.badge !== "" && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                            active ? "bg-white/20 text-white" : "bg-[#ECFDF5] text-[#0F766E]"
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
          );
        })}
      </nav>
      </>
    );
  }

  const activeItem = navItems.find((n) => n.id === activeTab);

  return (
    <div className="flex min-h-screen bg-[#FAFBFC] text-[#0F172A]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col border-r border-[#D1E7E0] bg-white">
        <div className="flex items-center gap-2.5 border-b border-[#E2E8F0] px-4 py-4">
          <img
            src="/api/branding/logo/file"
            alt="VGMF"
            className="h-9 w-9 rounded-xl border border-[#D1E7E0] bg-white object-contain p-0.5"
          />
          <div className="min-w-0">
            <p className="truncate font-serif text-sm font-bold text-[#0F172A]">{portalTitle}</p>
            <p className="truncate text-[10px] font-bold uppercase tracking-wider text-[#B8860B]">
              {portalBadge}
            </p>
          </div>
        </div>

        {renderNavList(false)}

        <div className="border-t border-[#E2E8F0] p-3 space-y-2">
          {classicHref && (
            <a
              href={classicHref}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#D1E7E0] bg-[#F0FDFA] px-3 py-2 text-xs font-bold text-[#0F766E] hover:bg-[#ECFDF5]"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Classic View (All Legacy Tools)
            </a>
          )}
          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Left Slide-Over Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0F172A]/45 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src="/api/branding/logo/file"
                  alt="VGMF"
                  className="h-8 w-8 rounded-lg border border-[#D1E7E0] bg-white object-contain p-0.5"
                />
                <div className="min-w-0">
                  <p className="truncate font-serif text-sm font-bold text-[#0F172A]">{portalTitle}</p>
                  <p className="truncate text-[10px] font-bold uppercase tracking-wider text-[#B8860B]">
                    {portalBadge}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close drawer"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D1E7E0] bg-white text-[#0F172A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {user && (
              <div className="mx-3 mt-3 rounded-xl border border-[#D1E7E0] bg-[#F0FDFA] px-3 py-2">
                <p className="truncate text-xs font-bold text-[#0F172A]">{displayName(user)}</p>
                <p className="truncate text-[11px] text-[#475569]">{user.email || user.role || ""}</p>
              </div>
            )}

            {renderNavList(true)}

            <div className="border-t border-[#E2E8F0] p-3 space-y-2">
              {classicHref && (
                <a
                  href={classicHref}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#D1E7E0] bg-[#F0FDFA] px-3 py-2 text-xs font-bold text-[#0F766E]"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Classic View
                </a>
              )}
              {onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700"
                >
                  <LogOut className="h-3.5 w-3.5" /> Sign Out
                </button>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[#D1E7E0] bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#D1E7E0] bg-white text-[#0F172A] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-serif text-lg font-bold text-[#0D5C4D]">
                {activeItem?.label || portalTitle}
              </h1>
              {user && (
                <p className="truncate text-[11px] text-[#64748B]">
                  Signed in as <strong className="text-[#0F172A]">{displayName(user)}</strong>
                  {user.role ? ` · ${user.role}` : ""}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {headerRight}
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#0D5C4D] disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            )}
            <Link
              href="/"
              className="hidden sm:inline-flex items-center rounded-xl border border-[#0F766E] bg-white px-3 py-2 text-xs font-bold text-[#0F766E] hover:bg-[#ECFDF5]"
            >
              Home
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
