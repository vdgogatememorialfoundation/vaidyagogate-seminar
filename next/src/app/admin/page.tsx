"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ArrowRightLeft,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  CalendarClock,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  Download,
  FileSpreadsheet,
  FileText,
  Globe,
  HeartPulse,
  LayoutDashboard,
  LifeBuoy,
  Loader2,
  Mail,
  MessageCircle,
  MessageSquare,
  QrCode,
  Radar,
  Radio,
  Receipt,
  RotateCcw,
  ScanLine,
  Search,
  Send,
  Settings,
  ShoppingBag,
  Sliders,
  Star,
  Stethoscope,
  Store,
  Ticket,
  UserCheck,
  UserPlus,
  UserCog,
  Users,
  Video,
  XCircle,
} from "lucide-react";
import PortalLoginCard from "@/components/PortalLoginCard";
import PortalSidebarLayout, { type SidebarNavGroup } from "@/components/PortalSidebarLayout";
import AdminSeminarsModule from "@/components/admin/AdminSeminarsModule";
import AdminOnlineSeminarsModule from "@/components/admin/AdminOnlineSeminarsModule";
import AdminRegFormModule from "@/components/admin/AdminRegFormModule";
import AdminApplicationsModule from "@/components/admin/AdminApplicationsModule";
import AdminBehalfRegisterModule from "@/components/admin/AdminBehalfRegisterModule";

function downloadCsv(filename: string, rows: any[]) {
  if (!rows.length) return;
  const cols = Object.keys(rows[0]).slice(0, 14);
  const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminPortalPage() {
  const [user, setUser] = useState<any>(null);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<string>("overview");
  const [toast, setToast] = useState("");
  const [searchQ, setSearchQ] = useState("");
  const [regFormSeminarId, setRegFormSeminarId] = useState<number | null>(null);

  // Core datasets
  const [seminars, setSeminars] = useState<any[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [onlineSettings, setOnlineSettings] = useState<any>(null);
  const [apps, setApps] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [maintSettings, setMaintSettings] = useState<any>(null);

  // Lazy-loaded datasets
  const [moduleData, setModuleData] = useState<Record<string, any>>({});
  const [moduleLoading, setModuleLoading] = useState(false);

  useEffect(() => {
    try {
      const raw =
        window.localStorage.getItem("vgmf_admin_user") ||
        window.localStorage.getItem("adminUser") ||
        window.localStorage.getItem("admin_user");
      if (raw) setUser(JSON.parse(raw));
    } catch {}
    setReady(true);
  }, []);

  const loadAdmin = useCallback(async (aid?: number) => {
    setLoading(true);
    try {
      const [s, cat, a, o, u, t, os, ms] = await Promise.all([
        fetch("/api/admin/seminars/all", { credentials: "include" }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
        fetch("/api/admin/event-categories", { credentials: "include" }).then((r) => (r.ok ? r.json() : { categories: [] })).catch(() => ({ categories: [] })),
        fetch("/api/admin/applications", { credentials: "include" }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
        fetch("/api/admin/orders", { credentials: "include" }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
        fetch("/api/admin/users", { credentials: "include" }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
        fetch("/api/admin/support-tickets", { credentials: "include" }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
        aid ? fetch(`/api/admin/online-seminar/settings?actingAdminId=${aid}`, { credentials: "include" }).then((r) => (r.ok ? r.json() : null)).catch(() => null) : Promise.resolve(null),
        fetch("/api/admin/maintenance-settings", { credentials: "include" }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      ]);
      setSeminars(Array.isArray(s) ? s : s?.seminars || []);
      setCategories(Array.isArray(cat?.categories) && cat.categories.length ? cat.categories : ["National Seminar", "Workshop", "Online Webinar", "Case Presentation"]);
      setApps(Array.isArray(a) ? a : a?.applications || []);
      setOrders(Array.isArray(o) ? o : o?.orders || []);
      setUsers(Array.isArray(u) ? u : u?.users || []);
      setTickets(Array.isArray(t) ? t : t?.tickets || []);
      setOnlineSettings(os);
      setMaintSettings(ms);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) loadAdmin(Number(user.id || user.user_id || 5));
  }, [user, loadAdmin]);

  useEffect(() => {
    if (!user) return;
    const map: Record<string, string> = {
      schedules: "/api/event-schedules",
      cases: "/api/admin/case-applications",
      "case-mgmt": "/api/judge/case/criteria",
      feedback: "/api/admin/feedback",
      "contact-inquiries": "/api/admin/contact-inquiries",
      cancellations: "/api/admin/cancellations",
      refunds: "/api/admin/refunds",
      books: "/api/books",
      videos: "/api/admin/videos",
      certificates: "/api/admin/certificates",
      volunteers: "/api/admin/volunteers",
      "volunteer-assignments": "/api/admin/volunteer-assignments",
      etickets: "/api/admin/etickets",
      "scanner-logs": "/api/admin/scanner-logs",
      "activity-logs": "/api/admin/activity-logs",
      "site-cms": "/api/public/site-cms",
      "system-health": "/api/health",
    };
    const ep = map[tab];
    if (!ep || moduleData[tab] !== undefined) return;
    setModuleLoading(true);
    fetch(ep, { credentials: "include" })
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => setModuleData((prev) => ({ ...prev, [tab]: d ?? [] })))
      .catch(() => setModuleData((prev) => ({ ...prev, [tab]: [] })))
      .finally(() => setModuleLoading(false));
  }, [tab, user, moduleData]);

  async function addCategory(name: string) {
    const res = await fetch("/api/admin/event-categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok && d.categories) {
      setCategories(d.categories);
      setToast(`Added category "${name}".`);
    }
  }

  async function toggleMaintenance(enabled: boolean) {
    const res = await fetch("/api/admin/maintenance-settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        ...(maintSettings || {}),
        enabled,
        maintenance_enabled: enabled,
        go_live_at: null,
      }),
    });
    if (res.ok) {
      setMaintSettings((prev: any) => ({ ...(prev || {}), enabled, maintenance_enabled: enabled }));
      setToast(enabled ? "Maintenance Mode ENABLED." : "Maintenance Mode DISABLED.");
    }
  }

  function logout() {
    ["vgmf_admin_user", "adminUser", "admin_user", "admin_auth"].forEach((k) => window.localStorage.removeItem(k));
    setUser(null);
  }

  if (!ready) return null;
  if (!user) {
    return (
      <PortalLoginCard
        title="Admin Command Center"
        subtitle="Sign in with your VGMF Administrator credentials to manage seminars, forms, online halls, delegates, orders, and support."
        portalKey="admin"
        onSuccess={(u) => setUser(u)}
      />
    );
  }

  const adminId = Number(user.id || user.user_id || 5);
  const staffUsers = users.filter((u) => /admin|staff|judge|support|scanner/i.test(String(u.role || "")));
  const doctorUsers = users.filter((u) => !/admin|staff|judge|support|scanner/i.test(String(u.role || "")));
  const unpaidApps = apps.filter((a) => !/paid|confirm|approv|issu|check/i.test(String(a.status || a.payment_status || "")));
  const totalRevenue = orders.reduce((acc, o) => acc + (Number(o.amount || o.total_amount || 0) || 0), 0);

  const groups: SidebarNavGroup[] = [
    {
      group: "Core & Radar",
      items: [
        { id: "overview", label: "Overview", icon: LayoutDashboard },
        { id: "radar", label: "Application Radar", icon: Radar, badge: apps.length },
      ],
    },
    {
      group: "Events & Programmes",
      items: [
        { id: "seminars", label: "Seminar Management", icon: Calendar, badge: seminars.length },
        { id: "online", label: "Online Seminars", icon: Radio },
        { id: "schedules", label: "Event Schedules", icon: CalendarClock },
        { id: "reg-form", label: "Registration Form Fields", icon: Sliders },
        { id: "case-mgmt", label: "Case Management", icon: ClipboardCheck },
      ],
    },
    {
      group: "Delegates & People",
      items: [
        { id: "applications", label: "Review Applications", icon: ClipboardList, badge: apps.length },
        { id: "behalf-doctor", label: "Register Applicant (Admin)", icon: UserPlus },
        { id: "behalf-volunteer", label: "Volunteer App (Admin)", icon: UserCheck },
        { id: "payment-followup", label: "Payment Follow-up", icon: CreditCard, badge: unpaidApps.length || undefined },
        { id: "cases", label: "Review Case Applications", icon: FileText },
        { id: "doctors", label: "Doctors", icon: Stethoscope, badge: doctorUsers.length },
        { id: "volunteers", label: "Volunteers", icon: UserCheck },
        { id: "volunteer-assignments", label: "Volunteer Assignments", icon: Users },
        { id: "transfer", label: "Transfer Applications", icon: ArrowRightLeft },
      ],
    },
    {
      group: "Finance & Commerce",
      items: [
        { id: "payments", label: "Payments", icon: CreditCard, badge: orders.length },
        { id: "transactions", label: "Transactions", icon: Receipt },
        { id: "cancellations", label: "Cancellation Review", icon: XCircle },
        { id: "refunds", label: "Refund Tracking", icon: RotateCcw },
        { id: "books", label: "Book Sales", icon: BookOpen },
        { id: "pos", label: "On-spot POS", icon: Store },
      ],
    },
    {
      group: "Tickets, Gate & Certs",
      items: [
        { id: "etickets", label: "E-tickets", icon: Ticket },
        { id: "scanner-logs", label: "Scanner Activity", icon: ScanLine },
        { id: "certificates", label: "Certificate Management", icon: Award },
      ],
    },
    {
      group: "Media, Site & Comms",
      items: [
        { id: "videos", label: "Seminar Videos", icon: Video },
        { id: "site-cms", label: "Website & Doctor Updates", icon: Globe },
        { id: "support", label: "Support Tickets", icon: LifeBuoy, badge: tickets.length },
        { id: "support-desk", label: "Support Desk", icon: MessageSquare },
        { id: "contact-inquiries", label: "Website Contact", icon: Mail },
        { id: "feedback", label: "Seminar Feedback", icon: Star },
        { id: "email-compose", label: "Send Email", icon: Send },
        { id: "notifications", label: "Notifications", icon: Bell },
        { id: "whatsapp", label: "WhatsApp", icon: MessageCircle },
      ],
    },
    {
      group: "Operations & System",
      items: [
        { id: "staff-users", label: "Staff Users", icon: UserCog, badge: staffUsers.length },
        { id: "analytics", label: "Analytics", icon: BarChart3 },
        { id: "reports", label: "Reports & Exports", icon: FileSpreadsheet },
        { id: "activity-logs", label: "User & Doctor Activity", icon: Activity },
        { id: "system-health", label: "System & User Health", icon: HeartPulse },
        { id: "settings", label: "Global Settings", icon: Settings },
      ],
    },
  ];

  const renderTable = (rows: any[], emptyMsg: string) => {
    if (moduleLoading) {
      return (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white p-12">
          <Loader2 className="h-6 w-6 animate-spin text-burgundy" />
        </div>
      );
    }
    const list = Array.isArray(rows) ? rows : [];
    if (!list.length) {
      return <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">{emptyMsg}</div>;
    }
    const cols = Object.keys(list[0]).filter((k) => !/password|hash|token|html|body/i.test(k)).slice(0, 7);
    const q = searchQ.trim().toLowerCase();
    const filtered = q ? list.filter((r) => cols.some((c) => String(r[c] ?? "").toLowerCase().includes(q))) : list;

    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder="Search records..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-burgundy"
            />
          </div>
          <button
            type="button"
            onClick={() => downloadCsv(`vgmf-${tab}.csv`, filtered)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-ink hover:border-burgundy"
          >
            <Download className="h-3.5 w-3.5 text-burgundy" /> Export CSV ({filtered.length})
          </button>
        </div>
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0F294D] text-[11px] uppercase tracking-wider text-white">
              <tr>
                {cols.map((c) => (
                  <th key={c} className="whitespace-nowrap px-4 py-3 font-bold">{c.replace(/_/g, " ")}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.slice(0, 100).map((row, idx) => (
                <tr key={row.id ?? idx} className="hover:bg-[#EFF6FF]/40">
                  {cols.map((c) => (
                    <td key={c} className="max-w-[240px] truncate px-4 py-2.5 text-slate-700">
                      {typeof row[c] === "object" && row[c] !== null ? JSON.stringify(row[c]).slice(0, 60) : String(row[c] ?? "—")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <PortalSidebarLayout
      portalName="Admin Command Center"
      portalBadge="VGMF Seminar"
      userName={user.name || user.first_name || "Administrator"}
      userSub={user.email || "admin@vaidyagogate.org"}
      groups={groups}
      activeId={tab}
      onSelect={(id) => {
        setTab(id);
        setSearchQ("");
      }}
      onRefresh={() => loadAdmin(adminId)}
      loading={loading}
      onLogout={logout}
      searchable
    >
      {toast && (
        <div className="mb-5 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast("")} className="hover:underline">Dismiss</button>
        </div>
      )}

      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {[
              { label: "Events / Seminars", value: seminars.length, target: "seminars", icon: Calendar },
              { label: "Applications", value: apps.length, target: "applications", icon: ClipboardList },
              { label: "Orders / Payments", value: orders.length, target: "payments", icon: ShoppingBag },
              { label: "Registered Users", value: users.length, target: "doctors", icon: Users },
              { label: "Support Tickets", value: tickets.length, target: "support", icon: LifeBuoy },
            ].map((k) => {
              const Icon = k.icon;
              return (
                <button key={k.label} type="button" onClick={() => setTab(k.target)} className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-xs transition hover:border-burgundy/50">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{k.label}</p>
                    <Icon className="h-4 w-4 text-burgundy" />
                  </div>
                  <p className="mt-2 font-serif text-3xl font-bold text-ink">{k.value}</p>
                </button>
              );
            })}
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="font-serif text-lg font-bold text-ink">Quick Operational Shortcuts</h2>
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {[
                  { label: "Seminars", id: "seminars", icon: Calendar },
                  { label: "Online Seminars", id: "online", icon: Radio },
                  { label: "Reg. Form Fields", id: "reg-form", icon: Sliders },
                  { label: "Gate Scanner", href: "/scanner", icon: QrCode },
                  { label: "Staff Desk", href: "/staff", icon: BookOpen },
                  { label: "Judge Desk", href: "/judge", icon: ClipboardCheck },
                ].map((q: any) => {
                  const Icon = q.icon;
                  return q.href ? (
                    <Link key={q.label} href={q.href} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-bold text-ink hover:border-burgundy hover:bg-[#EFF6FF]">
                      <Icon className="h-4 w-4 text-burgundy" /> {q.label}
                    </Link>
                  ) : (
                    <button key={q.label} type="button" onClick={() => setTab(q.id)} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-left text-xs font-bold text-ink hover:border-burgundy hover:bg-[#EFF6FF]">
                      <Icon className="h-4 w-4 text-burgundy" /> {q.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="font-serif text-lg font-bold text-ink">Revenue &amp; Accounts Pulse</h2>
              <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-blue-100 bg-[#EFF6FF]/60 p-3.5">
                  <p className="text-slate-500">Order Volume</p>
                  <p className="mt-1 font-serif text-xl font-bold text-burgundy">₹{totalRevenue.toLocaleString("en-IN")}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
                  <p className="text-slate-500">Pending Follow-ups</p>
                  <p className="mt-1 font-serif text-xl font-bold text-ink">{unpaidApps.length}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "seminars" && (
        <AdminSeminarsModule
          seminars={seminars}
          categories={categories}
          onAddCategory={addCategory}
          onReload={() => loadAdmin(adminId)}
          onOpenFormBuilder={(sid) => {
            setRegFormSeminarId(sid);
            setTab("reg-form");
          }}
          onToast={setToast}
        />
      )}

      {tab === "online" && (
        <AdminOnlineSeminarsModule
          adminId={adminId}
          initialSettings={onlineSettings}
          onReload={() => loadAdmin(adminId)}
          onToast={setToast}
        />
      )}

      {tab === "reg-form" && (
        <AdminRegFormModule
          seminars={seminars}
          initialSeminarId={regFormSeminarId}
          onReload={() => loadAdmin(adminId)}
          onToast={setToast}
        />
      )}

      {tab === "applications" && <AdminApplicationsModule apps={apps} seminars={seminars} mode="applications" />}
      {tab === "behalf-doctor" && (
        <AdminBehalfRegisterModule
          seminars={seminars}
          adminId={adminId}
          volunteerMode={false}
          onRegistered={() => loadAdmin(adminId)}
          onToast={setToast}
        />
      )}
      {tab === "behalf-volunteer" && (
        <AdminBehalfRegisterModule
          seminars={seminars}
          adminId={adminId}
          volunteerMode={true}
          onRegistered={() => loadAdmin(adminId)}
          onToast={setToast}
        />
      )}
      {tab === "radar" && <AdminApplicationsModule apps={apps} seminars={seminars} mode="radar" />}
      {tab === "payment-followup" && <AdminApplicationsModule apps={apps} seminars={seminars} mode="payment-followup" />}
      {tab === "doctors" && renderTable(doctorUsers, "No doctor accounts found.")}
      {tab === "staff-users" && renderTable(staffUsers, "No staff/admin accounts found.")}
      {(tab === "payments" || tab === "transactions") && renderTable(orders, "No orders found.")}
      {(tab === "support" || tab === "support-desk") && renderTable(tickets, "No support tickets found.")}

      {tab === "settings" && (
        <div className="max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="font-serif text-xl font-bold text-ink">Global Settings &amp; Maintenance Mode</h2>
          <p className="mt-1 text-xs text-slate-500">Control live site availability for seminar.vaidyagogate.org.</p>
          <div className="mt-5 flex items-center justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
            <div>
              <p className="text-sm font-bold text-ink">Maintenance Mode</p>
              <p className="text-xs text-slate-500">
                Currently {maintSettings?.enabled || maintSettings?.maintenance_enabled ? "ACTIVE (503)" : "OFF (Live)"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => toggleMaintenance(!(maintSettings?.enabled || maintSettings?.maintenance_enabled))}
              className={`rounded-xl px-4 py-2 text-xs font-bold text-white ${
                maintSettings?.enabled || maintSettings?.maintenance_enabled ? "bg-emerald-600 hover:bg-emerald-700" : "bg-red-600 hover:bg-red-700"
              }`}
            >
              {maintSettings?.enabled || maintSettings?.maintenance_enabled ? "Disable Maintenance" : "Enable Maintenance"}
            </button>
          </div>
        </div>
      )}

      {tab === "pos" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Link href="/pos" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs hover:border-burgundy">
            <Store className="h-7 w-7 text-burgundy" />
            <h3 className="mt-3 font-serif text-lg font-bold text-ink">Open Book &amp; Seminar POS</h3>
            <p className="mt-1 text-xs text-slate-500">Walk-in book sales &amp; instant billing.</p>
          </Link>
          <Link href="/onspot" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs hover:border-burgundy">
            <UserCheck className="h-7 w-7 text-burgundy" />
            <h3 className="mt-3 font-serif text-lg font-bold text-ink">Open On-Spot Registration Desk</h3>
            <p className="mt-1 text-xs text-slate-500">Register delegates at the venue counter.</p>
          </Link>
        </div>
      )}

      {tab === "reports" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Export Applications CSV", rows: apps, file: "vgmf-applications.csv" },
            { label: "Export Orders CSV", rows: orders, file: "vgmf-orders.csv" },
            { label: "Export Users CSV", rows: users, file: "vgmf-users.csv" },
            { label: "Export Support Tickets CSV", rows: tickets, file: "vgmf-tickets.csv" },
          ].map((rep) => (
            <button key={rep.file} type="button" onClick={() => downloadCsv(rep.file, rep.rows)} className="flex flex-col items-start rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-xs hover:border-burgundy">
              <FileSpreadsheet className="h-6 w-6 text-burgundy" />
              <p className="mt-3 font-serif text-base font-bold text-ink">{rep.label}</p>
              <p className="mt-1 text-xs text-slate-500">{rep.rows.length} rows ready</p>
            </button>
          ))}
        </div>
      )}

      {tab === "analytics" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-bold text-slate-500">Total Revenue</p><p className="mt-2 font-serif text-3xl font-bold text-burgundy">₹{totalRevenue.toLocaleString("en-IN")}</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-bold text-slate-500">Total Applications</p><p className="mt-2 font-serif text-3xl font-bold text-ink">{apps.length}</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-bold text-slate-500">Confirmed Rate</p><p className="mt-2 font-serif text-3xl font-bold text-emerald-700">{apps.length ? Math.round(((apps.length - unpaidApps.length) / apps.length) * 100) : 0}%</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-bold text-slate-500">Registered Doctors</p><p className="mt-2 font-serif text-3xl font-bold text-ink">{doctorUsers.length}</p></div>
        </div>
      )}

      {["schedules","cases","case-mgmt","feedback","contact-inquiries","cancellations","refunds","books","videos","certificates","volunteers","volunteer-assignments","etickets","scanner-logs","activity-logs"].includes(tab) &&
        renderTable(
          Array.isArray(moduleData[tab])
            ? moduleData[tab]
            : moduleData[tab]?.items || moduleData[tab]?.rows || moduleData[tab]?.data || moduleData[tab]?.logs || moduleData[tab]?.books || [],
          `No records currently found for ${tab.replace(/-/g, " ")}.`
        )}

      {["site-cms","system-health","transfer","email-compose","notifications","whatsapp"].includes(tab) && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="font-serif text-lg font-bold capitalize text-ink">{tab.replace(/-/g, " ")}</h2>
          <p className="mt-1 text-xs text-slate-500">Native Next.js module synced with VGMF Seminar APIs.</p>
          {moduleData[tab] && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {Object.entries(moduleData[tab]).slice(0, 12).map(([k, v]) => (
                <div key={k} className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-3.5 text-xs">
                  <p className="font-bold uppercase tracking-wider text-slate-500">{k}</p>
                  <p className="mt-1 truncate font-semibold text-ink">
                    {Array.isArray(v) ? `${v.length} items` : typeof v === "object" && v !== null ? `${Object.keys(v).length} fields` : String(v ?? "—")}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </PortalSidebarLayout>
  );
}
