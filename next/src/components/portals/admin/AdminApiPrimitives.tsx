"use client";

import { useEffect, useState, ReactNode } from "react";
import { Search, RefreshCw } from "lucide-react";
import { PortalUser, portalHeaders } from "../PortalAuthHelper";

export function formatInr(val: any): string {
  const n = Number(val || 0);
  return "₹" + (Number.isFinite(n) ? n.toLocaleString("en-IN") : "0");
}

export function formatDate(val: any): string {
  if (!val) return "-";
  try {
    const d = new Date(val);
    if (isNaN(d.getTime())) return String(val);
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  } catch {
    return String(val);
  }
}

export function extractArray(data: any): any[] {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== "object") return [];
  for (const k of [
    "rows", "items", "data", "list", "results", "orders", "applications", "seminars",
    "users", "tickets", "volunteers", "assignments", "submissions", "candidates",
    "logs", "templates", "campaigns", "schedules", "inquiries", "videos", "programs",
    "departments", "agents", "holidays", "notices", "banners", "transactions", "attempts",
    "requests", "feedback", "invites", "gateways",
  ]) {
    if (Array.isArray(data[k])) return data[k];
  }
  return [];
}

export function useAdminEndpoint(url: string | null, user: PortalUser | null, depKey = 0) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!url || !user) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    fetch(url, { headers: portalHeaders(user), cache: "no-store" })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j?.error || `HTTP ${r.status}`);
        return j;
      })
      .then((j) => {
        if (!cancelled) setData(j);
      })
      .catch((e) => {
        if (!cancelled) setError(e?.message || "Failed to load");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [url, user?.id, depKey, tick]);

  return { data, rows: extractArray(data), loading, error, reload: () => setTick((t) => t + 1) };
}

export function AdminCard({
  title,
  subtitle,
  right,
  children,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-[#D1E7E0] bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-3">
        <div>
          <h2 className="font-serif text-base font-bold text-[#0F172A]">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-[#64748B]">{subtitle}</p>}
        </div>
        {right && <div className="flex flex-wrap items-center gap-2">{right}</div>}
      </div>
      {children}
    </div>
  );
}

export function AdminDataTable({
  rows,
  columns,
  loading,
  error,
  onReload,
  emptyText = "No records found.",
  searchPlaceholder = "Search records...",
}: {
  rows: any[];
  columns: { key: string; label: string; render?: (row: any) => ReactNode }[];
  loading?: boolean;
  error?: string;
  onReload?: () => void;
  emptyText?: string;
  searchPlaceholder?: string;
}) {
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const filtered = needle
    ? rows.filter((r) => JSON.stringify(r).toLowerCase().includes(needle))
    : rows;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full rounded-xl border border-[#CBD5E1] bg-white py-2 pl-9 pr-3 text-xs text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2 text-xs text-[#64748B]">
          <span>Showing {Math.min(filtered.length, 150)} of {filtered.length}</span>
          {onReload && (
            <button
              type="button"
              onClick={onReload}
              className="inline-flex items-center gap-1 rounded-lg border border-[#0F766E] bg-white px-2.5 py-1.5 text-xs font-bold text-[#0F766E] hover:bg-[#ECFDF5]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Sync
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
          {error}
        </div>
      )}

      {loading && rows.length === 0 ? (
        <p className="py-10 text-center text-xs text-[#64748B]">Loading live data...</p>
      ) : filtered.length === 0 ? (
        <p className="py-10 text-center text-xs text-[#64748B]">{emptyText}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#D1E7E0] bg-[#ECFDF5] text-[#0D5C4D]">
                {columns.map((c) => (
                  <th key={c.key} className="px-3 py-2.5 font-bold whitespace-nowrap">{c.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, 150).map((row, idx) => (
                <tr key={row.id ?? idx} className="border-b border-[#E2E8F0] hover:bg-[#F0FDFA]">
                  {columns.map((c) => (
                    <td key={c.key} className="px-3 py-2.5 text-[#0F172A]">
                      {c.render ? c.render(row) : String(row[c.key] ?? "-")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function StatusPill({ value }: { value: any }) {
  const s = String(value || "active").toLowerCase();
  const isBad = ["rejected", "cancelled", "failed", "banned", "disabled", "error"].some((k) => s.includes(k));
  const isWarn = ["pending", "submitted", "open", "review", "draft"].some((k) => s.includes(k));
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
        isBad
          ? "bg-red-50 text-red-700 border border-red-200"
          : isWarn
            ? "bg-amber-50 text-amber-800 border border-amber-200"
            : "bg-[#ECFDF5] text-[#0D5C4D] border border-[#D1E7E0]"
      }`}
    >
      {String(value || "active")}
    </span>
  );
}
