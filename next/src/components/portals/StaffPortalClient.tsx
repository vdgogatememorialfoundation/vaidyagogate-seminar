"use client";

import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  FileCheck2,
  IndianRupee,
  BookOpen,
  Ticket,
  LifeBuoy,
  MessageSquare,
  Search,
  Send,
  CheckCircle2,
  AlertCircle,
  Boxes,
  Store,
} from "lucide-react";
import { StaffInventory, StaffOnSpotPos, StaffBookOrderModal, StaffContactCenter } from "./StaffExtraModules";
import PortalLoginCard from "./PortalLoginCard";
import PortalShell from "./PortalShell";
import { PortalUser, loadPortalUser, clearPortalUser, portalHeaders } from "./PortalAuthHelper";

const SECTION_MAP: Record<string, string> = { books: "book-orders", orders: "payments", support: "support-tickets", contact: "contact-center" };

export default function StaffPortalClient() {
  const [user, setUser] = useState<PortalUser | null>(null);
  const [ready, setReady] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string>("");

  const [applications, setApplications] = useState<any[]>([]);
  const [seminarOrders, setSeminarOrders] = useState<any[]>([]);
  const [bookOrders, setBookOrders] = useState<any[]>([]);
  const [supportTickets, setSupportTickets] = useState<any[]>([]);
  const [contactItems, setContactItems] = useState<any[]>([]);

  const [searchQ, setSearchQ] = useState("");
  const [ticketQuery, setTicketQuery] = useState("");
  const [ticketResults, setTicketResults] = useState<any[]>([]);
  const [selectedSupport, setSelectedSupport] = useState<any>(null);
  const [replyText, setReplyText] = useState("");
  const [sectionIds, setSectionIds] = useState<string[] | null>(null);
  const [bookOrderId, setBookOrderId] = useState<string | number | null>(null);

  useEffect(() => {
    setUser(loadPortalUser("staff"));
    setReady(true);
  }, []);

  async function safeFetch(url: string, u: PortalUser) {
    try {
      const res = await fetch(url, { headers: portalHeaders(u), cache: "no-store" });
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : data?.rows || data?.orders || data?.applications || data?.tickets || data?.contacts || data?.items || [];
    } catch {
      return [];
    }
  }

  async function loadAll(u: PortalUser) {
    setLoading(true);
    fetch("/api/staff/session", { headers: portalHeaders(u), cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        const list = Array.isArray(d.sectionList) ? d.sectionList.map((x: any) => String(x.id)) : Object.keys(d.sections || {}).filter((k) => d.sections[k]);
        if (list.length) setSectionIds(list);
      })
      .catch(() => {});
    const [apps, sOrders, bOrders, sTickets, cCenter] = await Promise.all([
      safeFetch("/api/staff/applications", u),
      safeFetch("/api/staff/seminar-orders", u),
      safeFetch("/api/staff/book-sales/orders", u),
      safeFetch("/api/staff/support-tickets", u),
      safeFetch("/api/staff/contact-center", u),
    ]);
    setApplications(apps);
    setSeminarOrders(sOrders);
    setBookOrders(bOrders);
    setSupportTickets(sTickets);
    setContactItems(cCenter);
    setLoading(false);
  }

  useEffect(() => {
    if (user) loadAll(user);
  }, [user]);

  async function updateAppStatus(appId: number, status: string) {
    if (!user) return;
    setNotice("");
    try {
      const res = await fetch("/api/staff/applications/status", {
        method: "POST",
        headers: portalHeaders(user),
        body: JSON.stringify({ applicationId: appId, status, actingStaffId: user.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Status update failed");
      setNotice(`Application #${appId} updated to ${status}.`);
      await loadAll(user);
    } catch (err: any) {
      setNotice(err?.message || "Failed to update status.");
    }
  }

  async function escalateApp(appId: number) {
    if (!user) return;
    const note = window.prompt("Escalate to higher authority — describe the issue (required for senior/authority reviewers):", "");
    if (note === null) return;
    if (!note.trim()) return setNotice("Please enter a note explaining why this needs higher authority.");
    const res = await fetch(`/api/staff/applications/${appId}/escalate`, { method: "POST", headers: portalHeaders(user), body: JSON.stringify({ actingStaffId: user.id, note: note.trim() }) });
    const data = await res.json().catch(() => ({}));
    setNotice(res.ok ? data?.message || "Escalated to higher authority." : data?.error || "Escalation failed");
    if (res.ok) await loadAll(user);
  }

  async function lookupEticket(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !ticketQuery.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/staff/etickets/lookup?q=${encodeURIComponent(ticketQuery.trim())}`, {
        headers: portalHeaders(user),
      });
      const data = await res.json().catch(() => ({}));
      setTicketResults(Array.isArray(data?.results) ? data.results : Array.isArray(data) ? data : []);
    } catch {
      setTicketResults([]);
    }
    setLoading(false);
  }

  async function replySupport(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !selectedSupport || !replyText.trim()) return;
    try {
      const res = await fetch(`/api/staff/support-tickets/${selectedSupport.id}/reply`, {
        method: "POST",
        headers: portalHeaders(user),
        body: JSON.stringify({ message: replyText.trim(), actingStaffId: user.id }),
      });
      if (res.ok) {
        setReplyText("");
        setNotice(`Reply sent to Support Ticket #${selectedSupport.id}.`);
        await loadAll(user);
      }
    } catch {}
  }

  if (!ready) return null;
  if (!user) {
    return (
      <PortalLoginCard
        portal="staff"
        title="Staff Operations Desk"
        subtitle="Registrations, orders, E-tickets & delegate support"
        onAuthenticated={setUser}
      />
    );
  }

  const q = searchQ.trim().toLowerCase();
  const filteredApps = applications.filter((a) =>
    !q || JSON.stringify(a).toLowerCase().includes(q)
  );
  const openTickets = supportTickets.filter((t) => !["closed", "resolved"].includes(String(t.status || "").toLowerCase()));

  return (
    <PortalShell
      portalTitle="Staff Operations"
      portalBadge="VGMF Front Desk"
      user={user}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onRefresh={() => loadAll(user)}
      refreshing={loading}
      onSignOut={() => { clearPortalUser("staff"); setUser(null); }}
      navItems={([
        { id: "pos", label: "On-spot Registration", icon: <Store className="h-4 w-4" />, group: "Desk" },
        { id: "overview", label: "Operations Overview", icon: <LayoutDashboard className="h-4 w-4" />, group: "Desk" },
        { id: "applications", label: "Applications", icon: <FileCheck2 className="h-4 w-4" />, badge: applications.length, group: "Desk" },
        { id: "orders", label: "Seminar Orders", icon: <IndianRupee className="h-4 w-4" />, badge: seminarOrders.length, group: "Commerce" },
        { id: "books", label: "Book Orders", icon: <BookOpen className="h-4 w-4" />, badge: bookOrders.length, group: "Commerce" },
        { id: "inventory", label: "Book Inventory", icon: <Boxes className="h-4 w-4" />, group: "Commerce" },
        { id: "etickets", label: "E-Ticket Lookup", icon: <Ticket className="h-4 w-4" />, group: "Tools" },
        { id: "support", label: "Support Tickets", icon: <LifeBuoy className="h-4 w-4" />, badge: openTickets.length, group: "Support" },
        { id: "contact", label: "Contact Center", icon: <MessageSquare className="h-4 w-4" />, badge: contactItems.length, group: "Support" },
      ] as any[]).filter((n) => n.id === "overview" || !sectionIds || sectionIds.includes(SECTION_MAP[n.id] || n.id))}
    >
      {notice && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-xs font-bold text-[#065F46]">
          <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> {notice}</span>
          <button type="button" onClick={() => setNotice("")} className="text-[#0F766E] hover:underline">Dismiss</button>
        </div>
      )}

      {activeTab === "overview" && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#D1E7E0] bg-white p-5 border-t-4 border-t-[#0F766E]">
              <p className="text-xs font-bold uppercase text-[#64748B]">Applications</p>
              <p className="mt-1.5 text-3xl font-extrabold text-[#0F172A]">{applications.length}</p>
            </div>
            <div className="rounded-2xl border border-[#D1E7E0] bg-white p-5 border-t-4 border-t-[#0F766E]">
              <p className="text-xs font-bold uppercase text-[#64748B]">Seminar Orders</p>
              <p className="mt-1.5 text-3xl font-extrabold text-[#0F172A]">{seminarOrders.length}</p>
            </div>
            <div className="rounded-2xl border border-[#D1E7E0] bg-white p-5 border-t-4 border-t-[#0F766E]">
              <p className="text-xs font-bold uppercase text-[#64748B]">Book Orders</p>
              <p className="mt-1.5 text-3xl font-extrabold text-[#0F172A]">{bookOrders.length}</p>
            </div>
            <div className="rounded-2xl border border-[#D1E7E0] bg-white p-5 border-t-4 border-t-[#B8860B]">
              <p className="text-xs font-bold uppercase text-[#64748B]">Open Support Tickets</p>
              <p className="mt-1.5 text-3xl font-extrabold text-[#B8860B]">{openTickets.length}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#D1E7E0] bg-white p-5">
            <h2 className="font-serif text-base font-bold text-[#0F172A]">Quick Desk Actions</h2>
            <div className="mt-3 flex flex-wrap gap-2.5">
              <button type="button" onClick={() => setActiveTab("applications")} className="rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-bold text-white hover:bg-[#0D5C4D]">
                Review Applications
              </button>
              <button type="button" onClick={() => setActiveTab("etickets")} className="rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-bold text-white hover:bg-[#0D5C4D]">
                Lookup Delegate E-Ticket
              </button>
              <button type="button" onClick={() => setActiveTab("support")} className="rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-bold text-white hover:bg-[#0D5C4D]">
                Open Support Desk ({openTickets.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === "applications" && (
        <div className="rounded-2xl border border-[#D1E7E0] bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-base font-bold text-[#0F172A]">Seminar Applications ({filteredApps.length})</h2>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                type="text"
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Search name, app no, email..."
                className="w-full rounded-xl border border-[#CBD5E1] bg-white py-2 pl-9 pr-3 text-xs focus:border-[#0F766E] focus:outline-none"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#D1E7E0] bg-[#ECFDF5] text-[#0D5C4D]">
                  <th className="px-3 py-2.5 font-bold">App No</th>
                  <th className="px-3 py-2.5 font-bold">Delegate</th>
                  <th className="px-3 py-2.5 font-bold">Seminar</th>
                  <th className="px-3 py-2.5 font-bold">Status</th>
                  <th className="px-3 py-2.5 font-bold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredApps.slice(0, 80).map((a) => (
                  <tr key={a.id} className="border-b border-[#E2E8F0] hover:bg-[#F0FDFA]">
                    <td className="px-3 py-2.5 font-mono font-bold text-[#0F766E]">{a.application_no || `#${a.id}`}</td>
                    <td className="px-3 py-2.5">
                      <p className="font-bold text-[#0F172A]">{a.full_name || a.applicant_name || a.email || "Delegate"}</p>
                      <p className="text-[11px] text-[#64748B]">{a.email || a.phone || ""}</p>
                    </td>
                    <td className="px-3 py-2.5 text-[#334155]">{a.seminar_title || `Seminar #${a.seminar_id}`}</td>
                    <td className="px-3 py-2.5">
                      <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#0D5C4D]">
                        {a.status || "submitted"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        <button type="button" onClick={() => updateAppStatus(a.id, "approved")} className="rounded-lg bg-[#0F766E] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#0D5C4D]">
                          Approve
                        </button>
                        <button type="button" onClick={() => escalateApp(a.id)} className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100">
                          Escalate
                        </button>
                        <button type="button" onClick={() => updateAppStatus(a.id, "rejected")} className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100">
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "orders" && (
        <div className="rounded-2xl border border-[#D1E7E0] bg-white p-5">
          <h2 className="mb-3 font-serif text-base font-bold text-[#0F172A]">Seminar Orders ({seminarOrders.length})</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#D1E7E0] bg-[#ECFDF5] text-[#0D5C4D]">
                  <th className="px-3 py-2.5 font-bold">Order</th>
                  <th className="px-3 py-2.5 font-bold">Delegate</th>
                  <th className="px-3 py-2.5 font-bold">Amount</th>
                  <th className="px-3 py-2.5 font-bold">Status</th>
                </tr>
              </thead>
              <tbody>
                {seminarOrders.slice(0, 80).map((o) => (
                  <tr key={o.id} className="border-b border-[#E2E8F0] hover:bg-[#F0FDFA]">
                    <td className="px-3 py-2.5 font-mono font-bold text-[#0F766E]">{o.order_no || o.razorpay_order_id || `#${o.id}`}</td>
                    <td className="px-3 py-2.5">{o.full_name || o.email || `User #${o.user_id}`}</td>
                    <td className="px-3 py-2.5 font-bold">₹{Number(o.amount || o.total_amount || 0).toLocaleString("en-IN")}</td>
                    <td className="px-3 py-2.5 uppercase font-bold text-[#0D5C4D]">{o.status || "pending"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "books" && (
        <div className="rounded-2xl border border-[#D1E7E0] bg-white p-5">
          <h2 className="mb-3 font-serif text-base font-bold text-[#0F172A]">Book Sales Orders ({bookOrders.length})</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#D1E7E0] bg-[#ECFDF5] text-[#0D5C4D]">
                  <th className="px-3 py-2.5 font-bold">Order</th>
                  <th className="px-3 py-2.5 font-bold">Customer</th>
                  <th className="px-3 py-2.5 font-bold">Amount</th>
                  <th className="px-3 py-2.5 font-bold">Fulfillment</th>
                </tr>
              </thead>
              <tbody>
                {bookOrders.slice(0, 80).map((o) => (
                  <tr key={o.id} onClick={() => setBookOrderId(o.id)} className="cursor-pointer border-b border-[#E2E8F0] hover:bg-[#F0FDFA]">
                    <td className="px-3 py-2.5 font-mono font-bold text-[#0F766E]">{o.order_no || o.order_code || `#${o.id}`}</td>
                    <td className="px-3 py-2.5">{o.customer_name || o.full_name || o.phone || "-"}</td>
                    <td className="px-3 py-2.5 font-bold">₹{Number(o.total_amount || o.amount || 0).toLocaleString("en-IN")}</td>
                    <td className="px-3 py-2.5 uppercase font-bold text-[#0D5C4D]">{o.fulfillment_status || o.status || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "etickets" && (
        <div className="rounded-2xl border border-[#D1E7E0] bg-white p-5 space-y-4">
          <h2 className="font-serif text-base font-bold text-[#0F172A]">Delegate E-Ticket Lookup</h2>
          <form onSubmit={lookupEticket} className="flex gap-2">
            <input
              type="text"
              value={ticketQuery}
              onChange={(e) => setTicketQuery(e.target.value)}
              placeholder="Search by ticket code, name, email, or phone..."
              className="flex-1 rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none"
            />
            <button type="submit" className="rounded-xl bg-[#0F766E] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0D5C4D]">
              Search
            </button>
          </form>
          {ticketResults.length > 0 && (
            <div className="grid gap-3 md:grid-cols-2">
              {ticketResults.map((t, i) => (
                <div key={i} className="rounded-xl border border-[#D1E7E0] bg-[#F0FDFA] p-4 text-xs space-y-1">
                  <p className="font-mono font-bold text-[#0F766E]">{t.ticket_number || t.ticket_code || `Ticket #${t.id}`}</p>
                  <p className="font-bold text-sm text-[#0F172A]">{t.full_name || t.delegate_name || t.email}</p>
                  <p className="text-[#475569]">{t.seminar_title || ""} · {t.is_scanned ? "Checked In ✓" : "Not Scanned Yet"}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "support" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-2.5">
            {supportTickets.length === 0 ? (
              <div className="rounded-2xl border border-[#D1E7E0] bg-white p-8 text-center text-xs text-[#64748B]">No support tickets.</div>
            ) : (
              supportTickets.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedSupport(t)}
                  className={`w-full rounded-2xl border p-4 text-left ${
                    selectedSupport?.id === t.id ? "border-[#0F766E] bg-[#ECFDF5]" : "border-[#D1E7E0] bg-white hover:border-[#0F766E]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#0F766E]">#{t.id}</span>
                    <span className="rounded-full bg-white border border-[#D1E7E0] px-2 py-0.5 text-[10px] font-bold uppercase text-[#0D5C4D]">{t.status}</span>
                  </div>
                  <p className="mt-1 text-sm font-bold text-[#0F172A]">{t.subject || "Support Request"}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-[#64748B]">{t.description || t.message || ""}</p>
                </button>
              ))
            )}
          </div>
          <div className="lg:col-span-7">
            {!selectedSupport ? (
              <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-12 text-center text-xs text-[#64748B]">
                Select a support ticket on the left to view details and reply.
              </div>
            ) : (
              <form onSubmit={replySupport} className="rounded-2xl border border-[#D1E7E0] bg-white p-5 space-y-4">
                <div>
                  <p className="font-mono text-xs font-bold text-[#0F766E]">Ticket #{selectedSupport.id} · {selectedSupport.status}</p>
                  <h3 className="mt-1 font-serif text-lg font-bold text-[#0F172A]">{selectedSupport.subject}</h3>
                  <p className="mt-2 rounded-xl bg-[#F8FAFC] p-3 text-xs text-[#334155]">{selectedSupport.description || selectedSupport.message}</p>
                </div>
                <textarea
                  rows={3}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write staff response..."
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white p-3 text-xs focus:border-[#0F766E] focus:outline-none"
                />
                <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-bold text-white hover:bg-[#0D5C4D]">
                  <Send className="h-3.5 w-3.5" /> Send Reply
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {activeTab === "contact" && <StaffContactCenter user={user} />}
      {activeTab === "inventory" && <StaffInventory user={user} />}
      {activeTab === "pos" && <StaffOnSpotPos user={user} />}
      {bookOrderId != null && <StaffBookOrderModal user={user} orderId={bookOrderId} onClose={() => setBookOrderId(null)} onChanged={() => loadAll(user)} />}
    </PortalShell>
  );
}
