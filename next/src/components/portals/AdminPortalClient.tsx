"use client";

import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  CalendarDays,
  FileCheck2,
  IndianRupee,
  BookOpen,
  LifeBuoy,
  Users,
  HandHeart,
  Award,
  ClipboardList,
  X,
  CheckCircle2,
  Video,
  BarChart3,
  Settings,
  Mail,
  MessageSquare,
  QrCode,
  Activity,
  Truck,
  Bell,
  Globe,
  Sliders,
} from "lucide-react";
import PortalLoginCard from "./PortalLoginCard";
import PortalShell, { PortalNavItem } from "./PortalShell";
import { PortalUser, loadPortalUser, clearPortalUser, portalHeaders } from "./PortalAuthHelper";
import AdminEventsAndAppsModules from "./admin/AdminEventsAndAppsModules";
import AdminFinanceAndCommerceModules from "./admin/AdminFinanceAndCommerceModules";
import AdminAcademicAndOpsModules from "./admin/AdminAcademicAndOpsModules";
import AdminCommsAndSystemModules from "./admin/AdminCommsAndSystemModules";
import { NATIVE_ADMIN_MODULES } from "./admin/native/registry";

interface EligibilityPolicy {
  allowCheckedIn: boolean;
  allowPaidNotAttended: boolean;
  allowPublic: boolean;
  sourceSeminarIds: number[];
  customNote: string;
}

interface ModItem {
  id: string;
  label: string;
  group: string;
  indent?: boolean;
  href?: string;
}

const ALL_MODULES: ModItem[] = [
  { id: "overview", label: "Dashboard Overview", group: "Operations Console" },
  { id: "staff-users", label: "Staff users", group: "Operations Console" },
  { id: "doctors", label: "Doctors", group: "Operations Console" },
  { id: "seminars", label: "Seminar Management", group: "Operations Console" },
  { id: "online-seminars", label: "Online seminars", group: "Operations Console" },
  { id: "event-schedules", label: "Event Schedules", group: "Operations Console" },
  { id: "applications", label: "Review Applications", group: "Operations Console" },
  { id: "payment-followup", label: "Payment Follow-up", group: "Operations Console" },
  { id: "case-applications", label: "Review case applications", group: "Operations Console" },
  { id: "feedback", label: "Seminar Feedback", group: "Operations Console" },
  { id: "support-tickets", label: "Support Tickets", group: "Operations Console" },
  { id: "support-desk", label: "Support desk", group: "Operations Console" },
  { id: "contact-inquiries", label: "Website contact", group: "Operations Console" },
  { id: "email-compose", label: "Send email", group: "Operations Console" },
  { id: "transfer", label: "Transfer Applications", group: "Operations Console" },
  { id: "behalf-doctor", label: "Doctor applications (admin)", group: "Operations Console" },
  { id: "behalf-volunteer", label: "Volunteer applications (admin)", group: "Operations Console" },
  { id: "reg-form", label: "Registration Form Fields", group: "Operations Console" },
  { id: "site-cms", label: "Website & doctor updates", group: "Operations Console" },
  { id: "admin-payments", label: "Payments", group: "Operations Console" },
  { id: "cancellation-review", label: "Cancellation review", group: "Operations Console" },
  { id: "refund-tracking", label: "Refund tracking", group: "Operations Console" },
  { id: "book-sales", label: "Book sales", group: "Operations Console" },
  { id: "video-library", label: "Seminar videos", group: "Operations Console" },
  { id: "video-settings", label: "Video settings", group: "Operations Console", indent: true },
  { id: "video-analytics", label: "Watch analytics", group: "Operations Console", indent: true },
  { id: "video-price", label: "Personal price", group: "Operations Console", indent: true },
  { id: "transactions", label: "Transactions", group: "Operations Console" },
  { id: "certificates", label: "Certificate Management", group: "Operations Console" },
  { id: "volunteers", label: "Volunteers", group: "Operations Console" },
  { id: "volunteer-assignments", label: "Volunteer assignments", group: "Operations Console" },
  { id: "case-mgmt", label: "Case Management", group: "Operations Console" },
  { id: "analytics", label: "Analytics", group: "Operations Console" },
  { id: "reports", label: "Reports & Exports", group: "Operations Console" },
  { id: "etickets", label: "E-tickets", group: "Operations Console" },
  { id: "scanner-logs", label: "Scanner Activity", group: "Operations Console" },
  { id: "live-scanner", label: "Live check-in board", group: "Operations Console" },
  { id: "pos", label: "On-spot POS", group: "Operations Console" },
  { id: "feedback-form", label: "Feedback form editor", group: "Operations Console" },
  { id: "activity-logs", label: "User & doctor activity", group: "Operations Console" },
  { id: "notifications", label: "Notifications", group: "Operations Console" },
  { id: "whatsapp", label: "WhatsApp", group: "Operations Console" },
  { id: "live-radar", label: "Application Radar", group: "Operations Console" },
  { id: "system-platform", label: "System health", group: "Operations Console" },
  { id: "system-users", label: "User health", group: "Operations Console" },
  { id: "settings", label: "Global Settings", group: "Operations Console" },

  { id: "commerce-pos", label: "Order & courier POS", group: "Commerce", indent: true },
  { id: "commerce-admin-pos", label: "Main admin POS (retail)", group: "Commerce", indent: true, href: "/pos" },
  { id: "commerce-staff-pos", label: "Store POS (staff)", group: "Commerce", indent: true, href: "/pos" },
  { id: "commerce-desk", label: "Order desk", group: "Commerce", indent: true },
  { id: "commerce-book", label: "Schedule pickup", group: "Commerce", indent: true },
  { id: "commerce-track", label: "Shipment tracking", group: "Commerce", indent: true },
  { id: "commerce-returns", label: "Returns & replacements", group: "Commerce", indent: true },
  { id: "commerce-labels", label: "Shipping labels", group: "Commerce", indent: true },
  { id: "commerce-settings", label: "Shop settings", group: "Commerce", indent: true },
];

const EVENTS_TABS = new Set([
  "seminars", "online-seminars", "event-schedules", "reg-form", "feedback", "feedback-form",
  "applications", "payment-followup", "case-applications", "transfer", "behalf-doctor", "behalf-volunteer", "live-radar",
]);
const FINANCE_TABS = new Set([
  "orders", "admin-payments", "transactions", "cancellation-review", "refund-tracking", "pos",
  "book-sales", "commerce-pos", "commerce-desk", "commerce-book", "commerce-track", "commerce-returns", "commerce-labels", "commerce-settings",
]);
const ACADEMIC_TABS = new Set([
  "video-library", "video-settings", "video-analytics", "video-price", "case-mgmt", "certificates",
  "etickets", "scanner-logs", "live-scanner", "volunteers", "volunteer-assignments",
]);

function iconFor(group: string, id: string) {
  if (id === "overview") return <LayoutDashboard className="h-4 w-4" />;
  if (["seminars", "online-seminars", "event-schedules", "reg-form", "feedback", "feedback-form"].includes(id)) return <CalendarDays className="h-4 w-4" />;
  if (["applications", "payment-followup", "case-applications", "transfer", "behalf-doctor", "behalf-volunteer", "live-radar"].includes(id)) return <FileCheck2 className="h-4 w-4" />;
  if (["orders", "admin-payments", "transactions", "cancellation-review", "refund-tracking", "pos"].includes(id)) return <IndianRupee className="h-4 w-4" />;
  if (group === "Commerce" || id === "book-sales") return id.includes("track") || id.includes("book") || id.includes("label") ? <Truck className="h-4 w-4" /> : <BookOpen className="h-4 w-4" />;
  if (id.startsWith("video-")) return <Video className="h-4 w-4" />;
  if (id === "certificates") return <Award className="h-4 w-4" />;
  if (id === "case-mgmt") return <ClipboardList className="h-4 w-4" />;
  if (id.includes("volunteer")) return <HandHeart className="h-4 w-4" />;
  if (["etickets", "scanner-logs", "live-scanner"].includes(id)) return <QrCode className="h-4 w-4" />;
  if (id === "email-compose") return <Mail className="h-4 w-4" />;
  if (id === "notifications") return <Bell className="h-4 w-4" />;
  if (id === "whatsapp") return <MessageSquare className="h-4 w-4" />;
  if (["support-tickets", "support-desk", "contact-inquiries"].includes(id)) return <LifeBuoy className="h-4 w-4" />;
  if (id === "analytics" || id === "reports") return <BarChart3 className="h-4 w-4" />;
  if (id.includes("system") || id === "activity-logs") return <Activity className="h-4 w-4" />;
  if (id === "site-cms") return <Globe className="h-4 w-4" />;
  if (id === "settings") return <Settings className="h-4 w-4" />;
  if (id === "doctors" || id === "staff-users") return <Users className="h-4 w-4" />;
  return <Sliders className="h-4 w-4" />;
}

export default function AdminPortalClient() {
  const [user, setUser] = useState<PortalUser | null>(null);
  const [ready, setReady] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState("");

  const [seminars, setSeminars] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [supportTickets, setSupportTickets] = useState<any[]>([]);
  const [usersList, setUsersList] = useState<any[]>([]);

  const [eligSeminar, setEligSeminar] = useState<any>(null);
  const [eligPolicy, setEligPolicy] = useState<EligibilityPolicy>({
    allowCheckedIn: true,
    allowPaidNotAttended: true,
    allowPublic: true,
    sourceSeminarIds: [],
    customNote: "",
  });
  const [eligSaving, setEligSaving] = useState(false);

  useEffect(() => {
    setUser(loadPortalUser("admin"));
    setReady(true);
  }, []);

  async function safeList(url: string, u: PortalUser) {
    try {
      const res = await fetch(url, { headers: portalHeaders(u), cache: "no-store" });
      if (!res.ok) return [];
      const data = await res.json();
      if (Array.isArray(data)) return data;
      return data?.seminars || data?.applications || data?.orders || data?.users || data?.tickets || data?.rows || [];
    } catch {
      return [];
    }
  }

  async function loadAll(u: PortalUser) {
    setLoading(true);
    const [sems, apps, ords, sup, usrs] = await Promise.all([
      safeList("/api/admin/seminars/all", u),
      safeList("/api/admin/applications", u),
      safeList("/api/admin/orders", u),
      safeList("/api/admin/support-tickets", u),
      safeList("/api/admin/users", u),
    ]);
    setSeminars(sems);
    setApplications(apps);
    setOrders(ords);
    setSupportTickets(sup);
    setUsersList(usrs);
    setLoading(false);
  }

  useEffect(() => {
    if (user) loadAll(user);
  }, [user]);

  async function openEligibilityModal(sem: any) {
    setEligSeminar(sem);
    try {
      const res = await fetch(`/api/admin/seminars/${sem.id}/eligibility`, {
        headers: portalHeaders(user),
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      const p = data?.policy || {};
      setEligPolicy({
        allowCheckedIn: p.allowCheckedIn !== false,
        allowPaidNotAttended: p.allowPaidNotAttended !== false,
        allowPublic: p.allowPublic !== false,
        sourceSeminarIds: Array.isArray(p.sourceSeminarIds) ? p.sourceSeminarIds.map(Number) : [],
        customNote: String(p.customNote || ""),
      });
    } catch {
      setEligPolicy({ allowCheckedIn: true, allowPaidNotAttended: true, allowPublic: true, sourceSeminarIds: [], customNote: "" });
    }
  }

  async function saveEligibilityPolicy(e: React.FormEvent) {
    e.preventDefault();
    if (!eligSeminar) return;
    setEligSaving(true);
    try {
      const res = await fetch(`/api/admin/seminars/${eligSeminar.id}/eligibility`, {
        method: "POST",
        headers: portalHeaders(user),
        body: JSON.stringify(eligPolicy),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Failed to save policy");
      setToast(`Registration audience policy saved for "${eligSeminar.title}".`);
      setEligSeminar(null);
      if (user) await loadAll(user);
    } catch (err: any) {
      setToast(err?.message || "Could not save eligibility policy.");
    } finally {
      setEligSaving(false);
    }
  }

  if (!ready) return null;
  if (!user) {
    return (
      <PortalLoginCard
        portal="admin"
        title="Admin Control Centre"
        subtitle="Vaidya Gogate Memorial Foundation · Seminar Administration"
        onAuthenticated={setUser}
      />
    );
  }

  const totalRevenue = orders
    .filter((o) => ["paid", "success", "captured", "completed"].includes(String(o.status || "").toLowerCase()))
    .reduce((sum, o) => sum + Number(o.amount || o.total_amount || 0), 0);

  const openSupport = supportTickets.filter((t) => !["closed", "resolved"].includes(String(t.status || "").toLowerCase()));

  const navItems: PortalNavItem[] = ALL_MODULES.map((m) => ({
    id: m.id,
    label: m.label,
    group: m.group,
    indent: m.indent,
    href: m.href,
    icon: iconFor(m.group, m.id),
    badge:
      m.id === "seminars" ? seminars.length
      : m.id === "applications" ? applications.length
      : m.id === "orders" ? orders.length
      : m.id === "support-tickets" ? openSupport.length
      : m.id === "doctors" ? usersList.length
      : undefined,
  }));

  return (
    <PortalShell
      portalTitle="VGMF CMS"
      portalBadge="Operations console"
      user={user}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onRefresh={() => loadAll(user)}
      refreshing={loading}
      onSignOut={() => { clearPortalUser("admin"); setUser(null); }}
      navItems={navItems}
    >
      {toast && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-xs font-bold text-[#065F46]">
          <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> {toast}</span>
          <button type="button" onClick={() => setToast("")} className="text-[#0F766E] hover:underline">Dismiss</button>
        </div>
      )}

      {!NATIVE_ADMIN_MODULES[activeTab] && activeTab === "overview" && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#D1E7E0] bg-white p-5 border-t-4 border-t-[#0F766E]">
              <p className="text-xs font-bold uppercase text-[#64748B]">Total Seminars</p>
              <p className="mt-1.5 text-3xl font-extrabold text-[#0F172A]">{seminars.length}</p>
            </div>
            <div className="rounded-2xl border border-[#D1E7E0] bg-white p-5 border-t-4 border-t-[#0F766E]">
              <p className="text-xs font-bold uppercase text-[#64748B]">Registrations</p>
              <p className="mt-1.5 text-3xl font-extrabold text-[#0F172A]">{applications.length}</p>
            </div>
            <div className="rounded-2xl border border-[#D1E7E0] bg-white p-5 border-t-4 border-t-[#0F766E]">
              <p className="text-xs font-bold uppercase text-[#64748B]">Collected Revenue</p>
              <p className="mt-1.5 text-3xl font-extrabold text-[#0F766E]">₹{totalRevenue.toLocaleString("en-IN")}</p>
            </div>
            <div className="rounded-2xl border border-[#D1E7E0] bg-white p-5 border-t-4 border-t-[#B8860B]">
              <p className="text-xs font-bold uppercase text-[#64748B]">Open Support Tickets</p>
              <p className="mt-1.5 text-3xl font-extrabold text-[#B8860B]">{openSupport.length}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#D1E7E0] bg-white p-5">
            <h2 className="font-serif text-base font-bold text-[#0F172A]">Quick Actions</h2>
            <p className="mt-1 text-xs text-[#64748B]">
              Jump directly to common administrative tasks or use the sidebar menu to open any module:
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {[
                ["seminars", "Seminar Audience Eligibility"],
                ["applications", `Review Applications (${applications.length})`],
                ["orders", "Payments & Orders (₹)"],
                ["book-sales", "Book Sales"],
                ["commerce-desk", "Order Desk"],
                ["whatsapp", "WhatsApp Desk"],
                ["video-library", "Seminar Videos"],
                ["certificates", "Certificates"],
                ["etickets", "E-Tickets"],
                ["analytics", "Analytics"],
                ["reports", "Reports & CSV Exports"],
                ["settings", "Global Settings"],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className="rounded-xl bg-[#0F766E] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0D5C4D]"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {NATIVE_ADMIN_MODULES[activeTab] && (() => {
        const NativeModule = NATIVE_ADMIN_MODULES[activeTab];
        return (
          <NativeModule
            tab={activeTab}
            user={user}
            seminars={seminars}
            applications={applications}
            orders={orders}
            onRefreshCore={() => loadAll(user)}
            onToast={setToast}
          />
        );
      })()}

      {!NATIVE_ADMIN_MODULES[activeTab] && EVENTS_TABS.has(activeTab) && (
        <AdminEventsAndAppsModules
          tab={activeTab}
          user={user}
          seminars={seminars}
          applications={applications}
          onRefreshCore={() => loadAll(user)}
          onOpenEligibility={openEligibilityModal}
          onToast={setToast}
        />
      )}

      {!NATIVE_ADMIN_MODULES[activeTab] && FINANCE_TABS.has(activeTab) && (
        <AdminFinanceAndCommerceModules
          tab={activeTab}
          user={user}
          orders={orders}
          onRefreshCore={() => loadAll(user)}
          onToast={setToast}
        />
      )}

      {!NATIVE_ADMIN_MODULES[activeTab] && ACADEMIC_TABS.has(activeTab) && (
        <AdminAcademicAndOpsModules tab={activeTab} user={user} onToast={setToast} />
      )}

      {!NATIVE_ADMIN_MODULES[activeTab] && activeTab !== "overview" && !EVENTS_TABS.has(activeTab) && !FINANCE_TABS.has(activeTab) && !ACADEMIC_TABS.has(activeTab) && (
        <AdminCommsAndSystemModules
          tab={activeTab}
          user={user}
          seminars={seminars}
          applications={applications}
          orders={orders}
          supportTickets={supportTickets}
          usersList={usersList}
          onRefreshCore={() => loadAll(user)}
          onToast={setToast}
        />
      )}

      {/* NATIVE REACT AUDIENCE & ELIGIBILITY MODAL */}
      {eligSeminar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/50 p-4 backdrop-blur-[2px]">
          <form
            onSubmit={saveEligibilityPolicy}
            className="w-full max-w-lg rounded-2xl border border-[#D1E7E0] bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F766E]">
                  Event Registration Audience Policy
                </p>
                <h3 className="font-serif text-lg font-bold text-[#0F172A]">{eligSeminar.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setEligSeminar(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#D1E7E0] text-[#0F172A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <label className="flex items-start gap-3 rounded-xl border border-[#D1E7E0] bg-[#F0FDFA] p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={eligPolicy.allowCheckedIn}
                  onChange={(e) => setEligPolicy((p) => ({ ...p, allowCheckedIn: e.target.checked }))}
                  className="mt-0.5 h-4 w-4 accent-[#0F766E]"
                />
                <span className="text-xs">
                  <strong className="block text-[#0F172A]">Registered & Checked In Participants</strong>
                  <span className="text-[#475569]">Allow delegates who registered and scanned in at the venue.</span>
                </span>
              </label>

              <label className="flex items-start gap-3 rounded-xl border border-[#D1E7E0] bg-[#F0FDFA] p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={eligPolicy.allowPaidNotAttended}
                  onChange={(e) => setEligPolicy((p) => ({ ...p, allowPaidNotAttended: e.target.checked }))}
                  className="mt-0.5 h-4 w-4 accent-[#0F766E]"
                />
                <span className="text-xs">
                  <strong className="block text-[#0F172A]">Registered & Paid (Did Not Attend)</strong>
                  <span className="text-[#475569]">Allow delegates who paid for registration but missed venue check-in.</span>
                </span>
              </label>

              <label className="flex items-start gap-3 rounded-xl border border-[#D1E7E0] bg-[#F0FDFA] p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={eligPolicy.allowPublic}
                  onChange={(e) => setEligPolicy((p) => ({ ...p, allowPublic: e.target.checked }))}
                  className="mt-0.5 h-4 w-4 accent-[#0F766E]"
                />
                <span className="text-xs">
                  <strong className="block text-[#0F172A]">Open to Public / Other People</strong>
                  <span className="text-[#475569]">Keep ticked to allow everyone; untick to restrict exclusively to ticked participant groups above.</span>
                </span>
              </label>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#0F172A]">
                Reference Past Seminar(s) <span className="font-normal text-[#64748B]">(leave unchecked for any past seminar)</span>
              </label>
              <div className="max-h-32 overflow-y-auto rounded-xl border border-[#CBD5E1] bg-white p-2.5 space-y-1.5">
                {seminars
                  .filter((s) => Number(s.id) !== Number(eligSeminar.id))
                  .map((s) => {
                    const checked = eligPolicy.sourceSeminarIds.includes(Number(s.id));
                    return (
                      <label key={s.id} className="flex items-center gap-2 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const id = Number(s.id);
                            setEligPolicy((p) => ({
                              ...p,
                              sourceSeminarIds: e.target.checked
                                ? [...p.sourceSeminarIds, id]
                                : p.sourceSeminarIds.filter((x) => x !== id),
                            }));
                          }}
                          className="h-3.5 w-3.5 accent-[#0F766E]"
                        />
                        <span className="text-[#0F172A]">{s.title} (#{s.id})</span>
                      </label>
                    );
                  })}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#0F172A]">Custom Restriction Message (Optional)</label>
              <input
                type="text"
                value={eligPolicy.customNote}
                onChange={(e) => setEligPolicy((p) => ({ ...p, customNote: e.target.value }))}
                placeholder="e.g. Open exclusively to Manas Rog 3 checked-in delegates."
                className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEligSeminar(null)}
                className="rounded-xl border border-[#0F766E] bg-white px-4 py-2 text-xs font-bold text-[#0F766E] hover:bg-[#ECFDF5]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={eligSaving}
                className="rounded-xl bg-[#0F766E] px-5 py-2 text-xs font-bold text-white hover:bg-[#0D5C4D] disabled:opacity-60"
              >
                {eligSaving ? "Saving..." : "Save Audience Policy"}
              </button>
            </div>
          </form>
        </div>
      )}
    </PortalShell>
  );
}
