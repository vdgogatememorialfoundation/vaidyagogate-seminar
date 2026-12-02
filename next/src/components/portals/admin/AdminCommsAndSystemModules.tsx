"use client";

import { useState } from "react";
import { Send, Download, RefreshCw, Activity, ShieldAlert } from "lucide-react";
import { PortalUser, portalHeaders } from "../PortalAuthHelper";
import { AdminCard, AdminDataTable, StatusPill, formatDate, formatInr, useAdminEndpoint } from "./AdminApiPrimitives";

interface Props {
  tab: string;
  user: PortalUser;
  seminars: any[];
  applications: any[];
  orders: any[];
  supportTickets: any[];
  usersList: any[];
  onRefreshCore: () => void;
  onToast: (msg: string) => void;
}

export default function AdminCommsAndSystemModules({
  tab,
  user,
  seminars,
  applications,
  orders,
  supportTickets,
  usersList,
  onRefreshCore,
  onToast,
}: Props) {
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [ticketReply, setTicketReply] = useState("");
  const [mailTo, setMailTo] = useState("");
  const [mailSubject, setMailSubject] = useState("");
  const [mailBody, setMailBody] = useState("");
  const [waPhone, setWaPhone] = useState("");
  const [waMsg, setWaMsg] = useState("");
  const [selectedSemId, setSelectedSemId] = useState<string>(seminars[0]?.id ? String(seminars[0].id) : "7");

  const deskDepts = useAdminEndpoint(tab === "support-desk" ? "/api/admin/support-desk/departments" : null, user);
  const deskAgents = useAdminEndpoint(tab === "support-desk" ? "/api/admin/support-desk/agents" : null, user);
  const contacts = useAdminEndpoint(tab === "contact-inquiries" ? "/api/admin/contact-inquiries" : null, user);
  const notifLogs = useAdminEndpoint(tab === "notifications" ? "/api/admin/notification-logs" : null, user);
  const notifTpls = useAdminEndpoint(tab === "notifications" ? "/api/admin/notification-templates" : null, user);
  const waDash = useAdminEndpoint(tab === "whatsapp" ? "/api/admin/whatsapp/dashboard" : null, user);
  const waTpls = useAdminEndpoint(tab === "whatsapp" ? "/api/admin/whatsapp/templates" : null, user);
  const waLogs = useAdminEndpoint(tab === "whatsapp" ? "/api/admin/whatsapp/logs" : null, user);
  const banners = useAdminEndpoint(tab === "site-cms" ? "/api/admin/homepage-banners" : null, user);
  const notices = useAdminEndpoint(tab === "site-cms" ? "/api/notices" : null, user);
  const analytics = useAdminEndpoint(tab === "analytics" ? `/api/admin/analytics/seminar/${selectedSemId}` : null, user);
  const activityLogs = useAdminEndpoint(tab === "activity-logs" ? "/api/admin/activity-logs" : null, user);
  const sysPlatform = useAdminEndpoint(tab === "system-platform" ? "/api/admin/system-health/platform" : null, user);
  const sysUsers = useAdminEndpoint(tab === "system-users" ? "/api/admin/system-health/users" : null, user);
  const globalSettings = useAdminEndpoint(tab === "settings" ? "/api/global_settings" : null, user);
  const gateways = useAdminEndpoint(tab === "settings" ? "/api/admin/payment_gateways" : null, user);
  const maintSettings = useAdminEndpoint(tab === "settings" ? "/api/admin/maintenance-settings" : null, user);
  const [settingKey, setSettingKey] = useState("");
  const [settingVal, setSettingVal] = useState("");
  const [newNoticeTitle, setNewNoticeTitle] = useState("");
  const [newNoticeMsg, setNewNoticeMsg] = useState("");

  async function sendTicketReply(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTicket || !ticketReply.trim()) return;
    const res = await fetch(`/api/support-ticket/${selectedTicket.id}/reply`, {
      method: "POST",
      headers: portalHeaders(user),
      body: JSON.stringify({ message: ticketReply.trim(), senderRole: "admin", userId: user.id }),
    });
    if (res.ok) {
      setTicketReply("");
      onToast(`Reply posted on Ticket #${selectedTicket.id}.`);
      onRefreshCore();
    }
  }

  async function setTicketStatus(id: number, status: string) {
    const res = await fetch(`/api/admin/support-ticket/${id}/status`, {
      method: "POST",
      headers: portalHeaders(user),
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      onToast(`Ticket #${id} marked ${status}.`);
      onRefreshCore();
    }
  }

  async function sendEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!mailTo.trim() || !mailSubject.trim() || !mailBody.trim()) return;
    const res = await fetch("/api/admin/email/send", {
      method: "POST",
      headers: portalHeaders(user),
      body: JSON.stringify({ to: mailTo.trim(), subject: mailSubject.trim(), body: mailBody.trim(), html: mailBody.trim() }),
    });
    const d = await res.json().catch(() => ({}));
    onToast(res.ok ? (d?.message || "Email sent.") : (d?.error || "Email send failed."));
    if (res.ok) { setMailSubject(""); setMailBody(""); }
  }

  async function sendWhatsApp(e: React.FormEvent) {
    e.preventDefault();
    if (!waPhone.trim() || !waMsg.trim()) return;
    const res = await fetch("/api/admin/whatsapp/send", {
      method: "POST",
      headers: portalHeaders(user),
      body: JSON.stringify({ phone: waPhone.trim(), message: waMsg.trim() }),
    });
    const d = await res.json().catch(() => ({}));
    onToast(res.ok ? (d?.message || "WhatsApp message queued.") : (d?.error || "WhatsApp send failed."));
    if (res.ok) { setWaMsg(""); waLogs.reload(); }
  }

  function downloadCsv(filename: string, rows: any[]) {
    if (!rows.length) { onToast("No rows to export."); return; }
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

  async function saveGlobalSetting(e: React.FormEvent) {
    e.preventDefault();
    if (!settingKey.trim()) return;
    const res = await fetch("/api/admin/global_settings", {
      method: "POST",
      headers: portalHeaders(user),
      body: JSON.stringify({ settings: [{ key: settingKey.trim(), value: settingVal }] }),
    });
    const d = await res.json().catch(() => ({}));
    onToast(res.ok ? `Setting "${settingKey.trim()}" saved.` : (d?.error || "Failed to save setting."));
    if (res.ok) { setSettingKey(""); setSettingVal(""); globalSettings.reload(); }
  }

  async function toggleMaintenance(enabled: boolean) {
    const res = await fetch("/api/admin/maintenance-settings", {
      method: "POST",
      headers: portalHeaders(user),
      body: JSON.stringify({ enabled }),
    });
    const d = await res.json().catch(() => ({}));
    onToast(res.ok ? `Maintenance mode ${enabled ? "enabled" : "disabled"}.` : (d?.error || "Update failed."));
    maintSettings.reload();
  }

  async function postNotice(e: React.FormEvent) {
    e.preventDefault();
    if (!newNoticeTitle.trim()) return;
    const res = await fetch("/api/admin/notices", {
      method: "POST",
      headers: portalHeaders(user),
      body: JSON.stringify({ title: newNoticeTitle.trim(), message: newNoticeMsg.trim() }),
    });
    if (res.ok) {
      onToast("Notice published.");
      setNewNoticeTitle("");
      setNewNoticeMsg("");
      notices.reload();
    }
  }

  async function toggleUserBan(targetId: number) {
    const res = await fetch("/api/admin/users/toggle_ban", {
      method: "POST",
      headers: portalHeaders(user),
      body: JSON.stringify({ userId: targetId }),
    });
    if (res.ok) {
      onToast(`Updated account status for User #${targetId}.`);
      onRefreshCore();
    }
  }

  // 1. SUPPORT TICKETS (2-column inbox)
  if (tab === "support-tickets") {
    return (
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-2.5">
          {supportTickets.length === 0 ? (
            <div className="rounded-2xl border border-[#D1E7E0] bg-white p-8 text-center text-xs text-[#64748B]">No support tickets.</div>
          ) : (
            supportTickets.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTicket(t)}
                className={`w-full rounded-2xl border p-4 text-left ${
                  selectedTicket?.id === t.id ? "border-[#0F766E] bg-[#ECFDF5]" : "border-[#D1E7E0] bg-white hover:border-[#0F766E]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[#0F766E]">#{t.id}</span>
                  <StatusPill value={t.status || "open"} />
                </div>
                <p className="mt-1 text-sm font-bold text-[#0F172A]">{t.subject || "Support Ticket"}</p>
                <p className="mt-0.5 line-clamp-2 text-xs text-[#64748B]">{t.description || t.message || ""}</p>
              </button>
            ))
          )}
        </div>
        <div className="lg:col-span-7">
          {!selectedTicket ? (
            <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-12 text-center text-xs text-[#64748B]">
              Select a support ticket on the left to reply or update its status.
            </div>
          ) : (
            <form onSubmit={sendTicketReply} className="rounded-2xl border border-[#D1E7E0] bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                <div>
                  <p className="font-mono text-xs font-bold text-[#0F766E]">Ticket #{selectedTicket.id}</p>
                  <h3 className="font-serif text-lg font-bold text-[#0F172A]">{selectedTicket.subject}</h3>
                </div>
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => setTicketStatus(selectedTicket.id, "resolved")} className="rounded-lg bg-[#0F766E] px-3 py-1.5 text-xs font-bold text-white">Resolve</button>
                  <button type="button" onClick={() => setTicketStatus(selectedTicket.id, "closed")} className="rounded-lg border border-[#0F766E] bg-white px-3 py-1.5 text-xs font-bold text-[#0F766E]">Close</button>
                </div>
              </div>
              <p className="rounded-xl bg-[#F8FAFC] p-3 text-xs text-[#334155]">{selectedTicket.description || selectedTicket.message}</p>
              <textarea
                rows={3}
                value={ticketReply}
                onChange={(e) => setTicketReply(e.target.value)}
                placeholder="Write official admin reply..."
                className="w-full rounded-xl border border-[#CBD5E1] p-3 text-xs focus:border-[#0F766E] focus:outline-none"
              />
              <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-bold text-white hover:bg-[#0D5C4D]">
                <Send className="h-3.5 w-3.5" /> Send Reply
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // 2. SUPPORT DESK
  if (tab === "support-desk") {
    return (
      <div className="space-y-5">
        <AdminCard title="Support Desk Departments">
          <AdminDataTable
            rows={deskDepts.rows}
            loading={deskDepts.loading}
            onReload={deskDepts.reload}
            columns={[
              { key: "id", label: "ID", render: (r) => `#${r.id}` },
              { key: "name", label: "Department", render: (r) => <strong>{r.name || r.title}</strong> },
              { key: "status", label: "Status", render: (r) => <StatusPill value={r.active === 0 ? "inactive" : "active"} /> },
            ]}
          />
        </AdminCard>
        <AdminCard title="Support Desk Agents">
          <AdminDataTable
            rows={deskAgents.rows}
            loading={deskAgents.loading}
            onReload={deskAgents.reload}
            columns={[
              { key: "name", label: "Agent", render: (r) => <strong>{r.name || r.full_name || r.email}</strong> },
              { key: "dept", label: "Department", render: (r) => r.department_name || r.department_id || "-" },
              { key: "status", label: "Status", render: (r) => <StatusPill value={r.status || "online"} /> },
            ]}
          />
        </AdminCard>
      </div>
    );
  }

  // 3. WEBSITE CONTACT
  if (tab === "contact-inquiries") {
    return (
      <AdminCard title="Website Contact Inquiries">
        <AdminDataTable
          rows={contacts.rows}
          loading={contacts.loading}
          error={contacts.error}
          onReload={contacts.reload}
          columns={[
            { key: "id", label: "ID", render: (r) => `#${r.id}` },
            { key: "name", label: "Sender", render: (r) => <div><strong>{r.name || "-"}</strong><p className="text-[11px] text-[#64748B]">{r.email || r.phone}</p></div> },
            { key: "subject", label: "Message", render: (r) => String(r.message || r.subject || "").slice(0, 120) },
            { key: "status", label: "Status", render: (r) => <StatusPill value={r.status || "open"} /> },
            { key: "created_at", label: "Date", render: (r) => formatDate(r.created_at) },
          ]}
        />
      </AdminCard>
    );
  }

  // 4. SEND EMAIL
  if (tab === "email-compose") {
    return (
      <AdminCard title="Send Official Email" subtitle="Dispatch email directly via configured VGMF SMTP / Brevo gateway.">
        <form onSubmit={sendEmail} className="space-y-3 max-w-2xl">
          <input type="email" required placeholder="Recipient Email" value={mailTo} onChange={(e) => setMailTo(e.target.value)} className="w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs" />
          <input type="text" required placeholder="Email Subject" value={mailSubject} onChange={(e) => setMailSubject(e.target.value)} className="w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs" />
          <textarea rows={6} required placeholder="Write message body..." value={mailBody} onChange={(e) => setMailBody(e.target.value)} className="w-full rounded-xl border border-[#CBD5E1] p-3 text-xs" />
          <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0D5C4D]">
            <Send className="h-3.5 w-3.5" /> Send Email
          </button>
        </form>
      </AdminCard>
    );
  }

  // 5. NOTIFICATIONS
  if (tab === "notifications") {
    return (
      <div className="space-y-5">
        <AdminCard
          title="Notification Templates & Delivery Logs"
          right={
            <button
              type="button"
              onClick={async () => {
                const r = await fetch("/api/admin/notification-queue/retry-failed", { method: "POST", headers: portalHeaders(user) });
                const d = await r.json().catch(() => ({}));
                onToast(d?.message || (r.ok ? "Failed queue retried." : "Retry failed."));
                notifLogs.reload();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0D5C4D]"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Retry Failed Queue
            </button>
          }
        >
          <AdminDataTable
            rows={notifLogs.rows}
            loading={notifLogs.loading}
            onReload={notifLogs.reload}
            columns={[
              { key: "event", label: "Event / Channel", render: (r) => <strong>{r.event_key || r.channel || "Notification"}</strong> },
              { key: "recipient", label: "Recipient", render: (r) => r.recipient || r.email || r.phone || "-" },
              { key: "status", label: "Status", render: (r) => <StatusPill value={r.status || "sent"} /> },
              { key: "created_at", label: "Date", render: (r) => formatDate(r.created_at) },
            ]}
          />
          {notifTpls.rows.length > 0 && (
            <p className="text-xs text-[#64748B]">Loaded {notifTpls.rows.length} notification templates.</p>
          )}
        </AdminCard>
      </div>
    );
  }

  // 6. WHATSAPP DESK
  if (tab === "whatsapp") {
    return (
      <div className="space-y-5">
        <AdminCard
          title="WhatsApp Business Desk"
          subtitle="Send quick WhatsApp updates, sync Meta templates, and review delivery logs."
          right={
            <button
              type="button"
              onClick={async () => {
                const r = await fetch("/api/admin/whatsapp/templates/sync", { method: "POST", headers: portalHeaders(user) });
                const d = await r.json().catch(() => ({}));
                onToast(d?.message || (r.ok ? "WhatsApp templates synced." : "Sync failed."));
                waTpls.reload();
              }}
              className="rounded-xl bg-[#0F766E] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0D5C4D]"
            >
              Sync Meta Templates ({waTpls.rows.length})
            </button>
          }
        >
          <form onSubmit={sendWhatsApp} className="grid gap-2.5 sm:grid-cols-3">
            <input type="text" required placeholder="Phone (e.g. 9198...)" value={waPhone} onChange={(e) => setWaPhone(e.target.value)} className="rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs" />
            <input type="text" required placeholder="Message text..." value={waMsg} onChange={(e) => setWaMsg(e.target.value)} className="rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs" />
            <button type="submit" className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-bold text-white hover:bg-[#0D5C4D]">
              <Send className="h-3.5 w-3.5" /> Send WhatsApp
            </button>
          </form>
          <AdminDataTable
            rows={waLogs.rows}
            loading={waLogs.loading}
            onReload={waLogs.reload}
            columns={[
              { key: "phone", label: "Phone", render: (r) => <span className="font-mono text-[#0F766E]">{r.phone || r.to_phone || "-"}</span> },
              { key: "template", label: "Template / Body", render: (r) => String(r.template_name || r.message || r.body || "-").slice(0, 90) },
              { key: "status", label: "Status", render: (r) => <StatusPill value={r.status || "sent"} /> },
              { key: "created_at", label: "Date", render: (r) => formatDate(r.created_at) },
            ]}
          />
          {waDash.data && <p className="text-[11px] text-[#64748B]">Meta API connected · {waTpls.rows.length} templates active.</p>}
        </AdminCard>
      </div>
    );
  }

  // 7. DOCTORS DIRECTORY & STAFF USERS
  if (tab === "doctors" || tab === "staff-users") {
    const filtered = usersList.filter((u) => {
      const role = String(u.role || "doctor").toLowerCase();
      return tab === "staff-users" ? role !== "doctor" && role !== "user" : role === "doctor" || role === "user";
    });
    return (
      <AdminCard title={tab === "staff-users" ? `Staff & Admin Users (${filtered.length})` : `Doctors Directory (${filtered.length})`}>
        <AdminDataTable
          rows={filtered}
          onReload={onRefreshCore}
          columns={[
            { key: "id", label: "User ID", render: (r) => <span className="font-mono font-bold text-[#0F766E]">{r.user_id_string || `#${r.id}`}</span> },
            { key: "name", label: "Name", render: (r) => <div><strong>{[r.first_name, r.last_name].filter(Boolean).join(" ") || r.full_name || r.email}</strong><p className="text-[11px] text-[#64748B]">{r.email}</p></div> },
            { key: "phone", label: "Phone", render: (r) => r.phone || "-" },
            { key: "role", label: "Role", render: (r) => <StatusPill value={r.role || "doctor"} /> },
            {
              key: "action",
              label: "Control",
              render: (r) => (
                <button type="button" onClick={() => toggleUserBan(r.id)} className="rounded-lg border border-[#0F766E] bg-white px-2.5 py-1 text-[11px] font-bold text-[#0F766E] hover:bg-[#ECFDF5]">
                  {r.is_banned ? "Unban" : "Toggle Status"}
                </button>
              ),
            },
          ]}
        />
      </AdminCard>
    );
  }

  // 8. WEBSITE & DOCTOR UPDATES (CMS)
  if (tab === "site-cms") {
    return (
      <div className="space-y-5">
        <AdminCard title={`Homepage Banners (${banners.rows.length})`}>
          <AdminDataTable
            rows={banners.rows}
            loading={banners.loading}
            onReload={banners.reload}
            columns={[
              { key: "id", label: "ID", render: (r) => `#${r.id}` },
              { key: "title", label: "Banner", render: (r) => <strong>{r.title || r.alt_text || r.image_url}</strong> },
              { key: "status", label: "Status", render: (r) => <StatusPill value={r.active === 0 ? "hidden" : "live"} /> },
            ]}
          />
        </AdminCard>
        <AdminCard title={`Portal Notices & Announcements (${notices.rows.length})`}>
          <AdminDataTable
            rows={notices.rows}
            loading={notices.loading}
            onReload={notices.reload}
            columns={[
              { key: "title", label: "Notice", render: (r) => <strong>{r.title || r.message}</strong> },
              { key: "created_at", label: "Posted", render: (r) => formatDate(r.created_at) },
            ]}
          />
        </AdminCard>
      </div>
    );
  }

  // 9. ANALYTICS
  if (tab === "analytics") {
    return (
      <AdminCard
        title="Seminar Analytics"
        right={
          <select value={selectedSemId} onChange={(e) => setSelectedSemId(e.target.value)} className="rounded-xl border border-[#CBD5E1] px-3 py-1.5 text-xs font-bold">
            {seminars.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
          </select>
        }
      >
        <pre className="max-h-96 overflow-auto rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs">
          {JSON.stringify(analytics.data || { totalRegistrations: applications.length, totalOrders: orders.length }, null, 2)}
        </pre>
      </AdminCard>
    );
  }

  // 10. REPORTS & EXPORTS
  if (tab === "reports") {
    return (
      <AdminCard title="Reports & CSV Exports" subtitle="Download instant CSV spreadsheets from live production data.">
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => downloadCsv("vgmf-registrations.csv", applications)} className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0D5C4D]">
            <Download className="h-4 w-4" /> Export Registrations CSV ({applications.length})
          </button>
          <button type="button" onClick={() => downloadCsv("vgmf-orders-inr.csv", orders)} className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0D5C4D]">
            <Download className="h-4 w-4" /> Export Payments & Orders CSV ({orders.length})
          </button>
          <button type="button" onClick={() => downloadCsv("vgmf-users.csv", usersList)} className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0D5C4D]">
            <Download className="h-4 w-4" /> Export Users CSV ({usersList.length})
          </button>
        </div>
      </AdminCard>
    );
  }

  // 11. ACTIVITY LOGS
  if (tab === "activity-logs") {
    return (
      <AdminCard title="User & Doctor Activity Logs">
        <AdminDataTable
          rows={activityLogs.rows}
          loading={activityLogs.loading}
          onReload={activityLogs.reload}
          columns={[
            { key: "action", label: "Action", render: (r) => <strong>{r.action || r.event_type || "-"}</strong> },
            { key: "actor", label: "User", render: (r) => r.user_email || r.email || `#${r.user_id || "-"}` },
            { key: "details", label: "Details", render: (r) => String(r.details || r.message || "").slice(0, 120) || "-" },
            { key: "created_at", label: "Date", render: (r) => formatDate(r.created_at) },
          ]}
        />
      </AdminCard>
    );
  }

  // 12. SYSTEM HEALTH & USER HEALTH
  if (tab === "system-platform" || tab === "system-users") {
    const src = tab === "system-platform" ? sysPlatform : sysUsers;
    return (
      <AdminCard
        title={tab === "system-platform" ? "System Platform Health" : "User Account Health"}
        right={<span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-bold text-[#0F766E]"><Activity className="h-3.5 w-3.5" /> Live Diagnostics</span>}
      >
        <pre className="max-h-[520px] overflow-auto rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs">
          {JSON.stringify(src.data || {}, null, 2)}
        </pre>
      </AdminCard>
    );
  }

  // 13. GLOBAL SETTINGS
  if (tab === "settings") {
    const settingsObj = globalSettings.data && typeof globalSettings.data === "object" ? globalSettings.data : {};
    const settingEntries = Object.entries(settingsObj).filter(([k]) => !k.startsWith("_"));
    const maintOn = Boolean(maintSettings.data?.enabled || maintSettings.data?.config?.enabled);
    return (
      <div className="space-y-5">
        <AdminCard
          title="Maintenance Mode & Payment Gateway Diagnostics"
          subtitle="Control live maintenance banner and verify Razorpay connectivity."
          right={
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => toggleMaintenance(!maintOn)} className="rounded-xl bg-[#0F766E] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0D5C4D]">
                {maintOn ? "Disable Maintenance Mode" : "Enable Maintenance Mode"}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const r = await fetch("/api/admin/payment_gateways/razorpay/test", { method: "POST", headers: portalHeaders(user) });
                  const d = await r.json().catch(() => ({}));
                  onToast(d?.message || (r.ok ? "Razorpay connection verified." : d?.error || "Razorpay test failed."));
                }}
                className="rounded-xl border border-[#0F766E] bg-white px-3.5 py-2 text-xs font-bold text-[#0F766E] hover:bg-[#ECFDF5]"
              >
                Test Razorpay Gateway
              </button>
            </div>
          }
        >
          <p className="text-xs text-[#475569]">
            Current Maintenance Status: <StatusPill value={maintOn ? "Maintenance ON" : "Site Live"} />
          </p>
        </AdminCard>

        <AdminCard title="Update Global Setting" subtitle="Edit or add any platform configuration key directly in PostgreSQL.">
          <form onSubmit={saveGlobalSetting} className="grid gap-2.5 sm:grid-cols-3">
            <input type="text" required placeholder="Setting Key (e.g. site_title)" value={settingKey} onChange={(e) => setSettingKey(e.target.value)} className="rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs" />
            <input type="text" placeholder="Value" value={settingVal} onChange={(e) => setSettingVal(e.target.value)} className="rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs" />
            <button type="submit" className="rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-bold text-white hover:bg-[#0D5C4D]">Save Setting</button>
          </form>
          {settingEntries.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#D1E7E0] bg-[#ECFDF5] text-[#0D5C4D]">
                    <th className="px-3 py-2 font-bold">Key</th>
                    <th className="px-3 py-2 font-bold">Value</th>
                    <th className="px-3 py-2 font-bold">Edit</th>
                  </tr>
                </thead>
                <tbody>
                  {settingEntries.slice(0, 60).map(([k, v]) => (
                    <tr key={k} className="border-b border-[#E2E8F0] hover:bg-[#F0FDFA]">
                      <td className="px-3 py-2 font-mono font-bold text-[#0F766E]">{k}</td>
                      <td className="px-3 py-2 max-w-md truncate text-[#334155]">{typeof v === "object" ? JSON.stringify(v) : String(v ?? "")}</td>
                      <td className="px-3 py-2">
                        <button type="button" onClick={() => { setSettingKey(k); setSettingVal(typeof v === "object" ? JSON.stringify(v) : String(v ?? "")); }} className="rounded-lg bg-[#0F766E] px-2.5 py-1 text-[11px] font-bold text-white">
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </AdminCard>
      </div>
    );
  }

  return (
    <AdminCard title="Module Ready">
      <p className="text-xs text-[#64748B] flex items-center gap-1.5"><ShieldAlert className="h-4 w-4 text-[#0F766E]" /> Select a module from the sidebar.</p>
    </AdminCard>
  );
}
