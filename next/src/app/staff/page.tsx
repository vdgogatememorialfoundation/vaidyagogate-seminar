"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { BookOpen, ClipboardList, CreditCard, LayoutDashboard, LifeBuoy, Mail, QrCode, Search, ShoppingBag, Store, Ticket, UserCheck } from "lucide-react";
import PortalLoginCard from "@/components/PortalLoginCard";
import PortalSidebarLayout, { type SidebarNavGroup } from "@/components/PortalSidebarLayout";
import AdminApplicationsModule from "@/components/admin/AdminApplicationsModule";

export default function StaffPortalPage() {
  const [user, setUser] = useState<any>(null);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState("overview");
  const [q, setQ] = useState("");
  const [apps, setApps] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [books, setBooks] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [etickets, setEtickets] = useState<any[]>([]);
  const [inquiries, setInquiries] = useState<any[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("vgmf_staff_user") || window.localStorage.getItem("staffUser");
      if (raw) setUser(JSON.parse(raw));
    } catch {}
    setReady(true);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [a, o, b, t, et, inq] = await Promise.all([
        fetch("/api/admin/applications", { credentials: "include" }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
        fetch("/api/admin/orders", { credentials: "include" }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
        fetch("/api/books", { credentials: "include" }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
        fetch("/api/admin/support-tickets", { credentials: "include" }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
        fetch("/api/admin/etickets", { credentials: "include" }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
        fetch("/api/admin/contact-inquiries", { credentials: "include" }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
      ]);
      setApps(Array.isArray(a) ? a : a?.applications || []);
      setOrders(Array.isArray(o) ? o : o?.orders || []);
      setBooks(Array.isArray(b) ? b : b?.books || []);
      setTickets(Array.isArray(t) ? t : t?.tickets || []);
      setEtickets(Array.isArray(et) ? et : et?.tickets || []);
      setInquiries(Array.isArray(inq) ? inq : inq?.inquiries || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (user) loadAll(); }, [user, loadAll]);

  function logout() {
    ["vgmf_staff_user", "staffUser", "seminar_staff_user"].forEach((k) => window.localStorage.removeItem(k));
    setUser(null);
  }

  if (!ready) return null;
  if (!user) return <PortalLoginCard title="Staff Operations Portal" subtitle="Sign in with your VGMF Staff credentials to manage delegate applications, book desk inventory, orders, e-tickets, POS, and support." portalKey="staff" onSuccess={(u) => setUser(u)} />;

  const bookOrders = orders.filter((o) => /book/i.test(String(o.type || o.order_type || o.item_name || "")));
  const groups: SidebarNavGroup[] = [{
    group: "Staff Workspace",
    items: [
      { id: "overview", label: "Overview", icon: LayoutDashboard },
      { id: "applications", label: "Applications", icon: ClipboardList, badge: apps.length },
      { id: "inventory", label: "Book Inventory", icon: BookOpen, badge: books.length },
      { id: "book-orders", label: "Book Orders", icon: ShoppingBag, badge: bookOrders.length },
      { id: "payments", label: "Payments & Orders", icon: CreditCard, badge: orders.length },
      { id: "etickets", label: "E-Tickets", icon: Ticket, badge: etickets.length },
      { id: "support", label: "Support Tickets", icon: LifeBuoy, badge: tickets.length },
      { id: "pos", label: "On-Spot POS", icon: Store },
      { id: "contact-center", label: "Contact Center", icon: Mail, badge: inquiries.length },
    ],
  }];

  const renderTable = (rows: any[], emptyText: string) => {
    const query = q.trim().toLowerCase();
    const list = query ? rows.filter((r) => JSON.stringify(r).toLowerCase().includes(query)) : rows;
    if (!list.length) return <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">{emptyText}</div>;
    const cols = Object.keys(list[0]).filter((k) => !/password|hash|token/i.test(k)).slice(0, 7);
    return (
      <div className="space-y-3">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search..." className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-burgundy" />
        </div>
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0F294D] text-[11px] uppercase tracking-wider text-white"><tr>{cols.map((c) => <th key={c} className="whitespace-nowrap px-4 py-3 font-bold">{c.replace(/_/g, " ")}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">{list.slice(0, 100).map((row, idx) => <tr key={row.id ?? idx} className="hover:bg-[#EFF6FF]/40">{cols.map((c) => <td key={c} className="max-w-[220px] truncate px-4 py-2.5 text-slate-700">{typeof row[c] === "object" && row[c] !== null ? JSON.stringify(row[c]).slice(0, 50) : String(row[c] ?? "—")}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <PortalSidebarLayout portalName="Staff Operations Portal" portalBadge="VGMF Desk" userName={user.name || user.first_name || "Staff"} userSub={user.email || "Operations Desk"} groups={groups} activeId={tab} onSelect={(id) => { setTab(id); setQ(""); }} onRefresh={loadAll} loading={loading} onLogout={logout}>
      {tab === "overview" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[{ label: "Applications", count: apps.length, id: "applications", icon: ClipboardList }, { label: "Orders", count: orders.length, id: "payments", icon: CreditCard }, { label: "Books", count: books.length, id: "inventory", icon: BookOpen }, { label: "Support", count: tickets.length, id: "support", icon: LifeBuoy }].map((k) => {
            const Icon = k.icon;
            return <button key={k.id} type="button" onClick={() => setTab(k.id)} className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-xs hover:border-burgundy"><div className="flex items-center justify-between"><span className="text-xs font-bold uppercase text-slate-500">{k.label}</span><Icon className="h-4 w-4 text-burgundy" /></div><p className="mt-2 font-serif text-3xl font-bold text-ink">{k.count}</p></button>;
          })}
        </div>
      )}
      {tab === "applications" && <AdminApplicationsModule apps={apps} mode="applications" />}
      {tab === "inventory" && renderTable(books, "No book inventory items found.")}
      {tab === "book-orders" && renderTable(bookOrders, "No book orders found.")}
      {tab === "payments" && renderTable(orders, "No orders found.")}
      {tab === "etickets" && renderTable(etickets, "No e-tickets found.")}
      {tab === "support" && renderTable(tickets, "No support tickets found.")}
      {tab === "contact-center" && renderTable(inquiries, "No contact inquiries found.")}
      {tab === "pos" && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Link href="/pos" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs hover:border-burgundy"><Store className="h-7 w-7 text-burgundy" /><h3 className="mt-3 font-serif text-lg font-bold text-ink">Book Desk POS</h3></Link>
          <Link href="/onspot" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs hover:border-burgundy"><UserCheck className="h-7 w-7 text-burgundy" /><h3 className="mt-3 font-serif text-lg font-bold text-ink">On-Spot Registration</h3></Link>
          <Link href="/scanner" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs hover:border-burgundy"><QrCode className="h-7 w-7 text-burgundy" /><h3 className="mt-3 font-serif text-lg font-bold text-ink">Gate QR Scanner</h3></Link>
        </div>
      )}
    </PortalSidebarLayout>
  );
}
