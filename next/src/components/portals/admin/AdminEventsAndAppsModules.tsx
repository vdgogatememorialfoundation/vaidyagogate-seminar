"use client";

import { useState } from "react";
import AdminSeminarDashboard from "./AdminSeminarDashboard";
import { ShieldCheck, Plus, Trash2, ArrowRightLeft, Radio, CheckCircle2, Pencil, X } from "lucide-react";
import { PortalUser, portalHeaders } from "../PortalAuthHelper";
import { AdminCard, AdminDataTable, StatusPill, formatDate, formatInr, useAdminEndpoint } from "./AdminApiPrimitives";

interface Props {
  tab: string;
  user: PortalUser;
  seminars: any[];
  applications: any[];
  onRefreshCore: () => void;
  onOpenEligibility: (sem: any) => void;
  onToast: (msg: string) => void;
}

export default function AdminEventsAndAppsModules({
  tab,
  user,
  seminars,
  applications,
  onRefreshCore,
  onOpenEligibility,
  onToast,
}: Props) {
  const [selectedSemId, setSelectedSemId] = useState<string>(seminars[0]?.id ? String(seminars[0].id) : "7");
  const [creatingSem, setCreatingSem] = useState(false);
  const [dashSem, setDashSem] = useState<any>(null);
  const [semSearch, setSemSearch] = useState("");
  const [editingSem, setEditingSem] = useState<any>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [newSem, setNewSem] = useState({ title: "", event_date: "", registration_end: "", price: "1800", venue_label: "", description: "" });
  const [newSched, setNewSched] = useState({ seminar_id: seminars[0]?.id ? String(seminars[0].id) : "7", title: "", start_time: "", end_time: "", speaker: "" });
  const [transferAppNo, setTransferAppNo] = useState("");
  const [transferTargetSem, setTransferTargetSem] = useState("");
  const [behalfEmail, setBehalfEmail] = useState("");
  const [behalfFound, setBehalfFound] = useState<any>(null);

  const onlineSettings = useAdminEndpoint(tab === "online-seminars" ? "/api/admin/online-seminar/settings" : null, user);
  const onlineInvites = useAdminEndpoint(tab === "online-seminars" ? "/api/admin/online-seminar/office" : null, user);
  const schedules = useAdminEndpoint(tab === "event-schedules" ? "/api/event-schedules" : null, user);
  const regForm = useAdminEndpoint(tab === "reg-form" ? "/api/registration-form-config" : null, user);
  const feedback = useAdminEndpoint(tab === "feedback" ? `/api/admin/feedback/seminar/${selectedSemId}` : null, user);
  const feedbackForm = useAdminEndpoint(tab === "feedback-form" ? "/api/admin/feedback-form" : null, user);
  const paymentFollowup = useAdminEndpoint(tab === "payment-followup" ? "/api/admin/application-contact/pending-payment" : null, user);
  const caseApps = useAdminEndpoint(tab === "case-applications" ? "/api/admin/case/submissions" : null, user);
  const liveRadar = useAdminEndpoint(tab === "live-radar" ? "/api/admin/live-radar" : null, user);

  async function createSeminar(e: React.FormEvent) {
    e.preventDefault();
    if (!newSem.title.trim()) return;
    setCreatingSem(true);
    try {
      const res = await fetch("/api/admin/seminars", {
        method: "POST",
        headers: portalHeaders(user),
        body: JSON.stringify({
          ...newSem,
          price: Number(newSem.price || 0),
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d?.error || "Failed to create seminar");
      onToast(`Seminar "${newSem.title}" created.`);
      setNewSem({ title: "", event_date: "", registration_end: "", price: "1800", venue_label: "", description: "" });
      onRefreshCore();
    } catch (err: any) {
      onToast(err?.message || "Failed to create seminar");
    } finally {
      setCreatingSem(false);
    }
  }

  async function saveEditSeminar(e: React.FormEvent) {
    e.preventDefault();
    if (!editingSem?.id) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/admin/seminars/${editingSem.id}`, {
        method: "PUT",
        headers: portalHeaders(user),
        body: JSON.stringify({
          ...editingSem,
          title: editingSem.title,
          description: editingSem.description || "",
          event_category: editingSem.event_category || "National Seminar",
          portal_year: editingSem.portal_year || "2026",
          event_date: editingSem.event_date || "",
          registration_start: editingSem.registration_start || "",
          registration_end: editingSem.registration_end || "",
          preregistration_enabled: Boolean(editingSem.preregistration_enabled),
          preregistration_start: editingSem.preregistration_start || "",
          preregistration_end: editingSem.preregistration_end || "",
          waiting_list_enabled: Boolean(editingSem.waiting_list_enabled),
          allow_application_edit: Boolean(editingSem.allow_application_edit),
          auto_confirm_registration: Boolean(editingSem.auto_confirm_registration),
          show_seats_public: editingSem.show_seats_public !== 0 && editingSem.show_seats_public !== false,
          capacity: Number(editingSem.capacity || 500),
          price: Number(editingSem.price ?? editingSem.fee ?? 0),
          location_text: editingSem.location_text || editingSem.venue_label || "",
          location_url: editingSem.location_url || "",
          whatsapp_group_url: editingSem.whatsapp_group_url || "",
          checkin_enabled: editingSem.checkin_enabled ? 1 : 0,
          checkin_date: editingSem.checkin_date || "",
          cert_scans_required: Number(editingSem.cert_scans_required || 1),
          public_list_enabled: Boolean(editingSem.public_list_enabled),
          is_active: editingSem.is_active === 0 ? 0 : 1,
          terms_conditions: editingSem.terms_conditions || "",
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d?.error || "Failed to update seminar");
      onToast(`Seminar "${editingSem.title}" updated.`);
      setEditingSem(null);
      onRefreshCore();
    } catch (err: any) {
      onToast(err?.message || "Failed to update seminar");
    } finally {
      setSavingEdit(false);
    }
  }

  async function deleteSeminar(sem: any) {
    if (!confirm(`Archive / delete seminar "${sem.title}"?`)) return;
    const res = await fetch(`/api/admin/seminars/${sem.id}`, {
      method: "DELETE",
      headers: portalHeaders(user),
    });
    const d = await res.json().catch(() => ({}));
    onToast(res.ok ? (d?.message || `Seminar "${sem.title}" updated.`) : (d?.error || "Delete failed."));
    if (res.ok) onRefreshCore();
  }

  async function updateAppStatus(appId: number, status: string) {
    const res = await fetch("/api/admin/applications/status", {
      method: "POST",
      headers: portalHeaders(user),
      body: JSON.stringify({ applicationId: appId, status }),
    });
    if (res.ok) {
      onToast(`Application #${appId} marked ${status}.`);
      onRefreshCore();
    }
  }

  async function addSchedule(e: React.FormEvent) {
    e.preventDefault();
    if (!newSched.title.trim()) return;
    const res = await fetch("/api/admin/event-schedules", {
      method: "POST",
      headers: portalHeaders(user),
      body: JSON.stringify(newSched),
    });
    if (res.ok) {
      onToast("Schedule item added.");
      setNewSched({ ...newSched, title: "", speaker: "" });
      schedules.reload();
    }
  }

  async function deleteSchedule(id: number) {
    const res = await fetch(`/api/admin/event-schedules/${id}`, {
      method: "DELETE",
      headers: portalHeaders(user),
    });
    if (res.ok) {
      onToast("Schedule removed.");
      schedules.reload();
    }
  }

  async function runTransfer(e: React.FormEvent) {
    e.preventDefault();
    if (!transferAppNo.trim() || !transferTargetSem) return;
    const res = await fetch("/api/admin/applications/transfer", {
      method: "POST",
      headers: portalHeaders(user),
      body: JSON.stringify({ applicationNo: transferAppNo.trim(), targetSeminarId: Number(transferTargetSem) }),
    });
    const d = await res.json().catch(() => ({}));
    onToast(res.ok ? (d?.message || "Application transferred.") : (d?.error || "Transfer failed."));
    if (res.ok) onRefreshCore();
  }

  async function lookupBehalfUser(e: React.FormEvent) {
    e.preventDefault();
    if (!behalfEmail.trim()) return;
    const res = await fetch(`/api/admin/users/lookup?q=${encodeURIComponent(behalfEmail.trim())}`, {
      headers: portalHeaders(user),
    });
    const d = await res.json().catch(() => ({}));
    setBehalfFound(d?.user || (Array.isArray(d) ? d[0] : d));
  }

  // 1. SEMINAR MANAGEMENT & AUDIENCE ELIGIBILITY
  if (tab === "seminars") {
    const semQ = semSearch.trim().toLowerCase();
    const shownSems = seminars.filter((s) => !semQ || [s.id, s.title, s.portal_year, s.status, s.event_date].join(" ").toLowerCase().includes(semQ));
    return (
      <div className="space-y-5">
        {dashSem && <AdminSeminarDashboard user={user} seminar={dashSem} applications={applications} onClose={() => setDashSem(null)} onToast={onToast} />}
        <input value={semSearch} onChange={(e) => setSemSearch(e.target.value)} placeholder="Search seminars by ID, title, year, or status…" className="w-full rounded-xl border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm" />
        <AdminCard
          title="Seminars & Registration Audience Policy"
          subtitle="Configure per-event registration eligibility (Checked-In, Paid Not Attended, or Public) and manage active seminars."
        >
          <div className="grid gap-4 md:grid-cols-2">
            {shownSems.map((s) => {
              let pol: any = null;
              try { pol = s.eligibility_policy_json ? JSON.parse(s.eligibility_policy_json) : null; } catch {}
              const restricted = pol && pol.allowPublic === false;
              return (
                <div key={s.id} className="rounded-2xl border border-[#D1E7E0] bg-[#FAFBFC] p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[11px] font-bold text-[#0F766E]">Seminar #{s.id}</span>
                      <h3 className="font-serif text-base font-bold text-[#0F172A]">{s.title}</h3>
                      <p className="text-xs text-[#64748B]">
                        {formatDate(s.event_date)} · Fee: {formatInr(s.price ?? s.fee ?? 0)}
                      </p>
                    </div>
                    <StatusPill value={restricted ? "Restricted" : "Open to Public"} />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => { setDashSem(s); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#8F2D2D] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#6A1F1F]"
                    >
                      Dashboard
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingSem({ ...s, event_date: s.event_date ? String(s.event_date).slice(0, 10) : "", registration_start: s.registration_start ? String(s.registration_start).slice(0, 10) : "", registration_end: s.registration_end ? String(s.registration_end).slice(0, 10) : "" })}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0D5C4D]"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit Event
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenEligibility(s)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#0F766E] bg-white px-3.5 py-2 text-xs font-bold text-[#0F766E] hover:bg-[#ECFDF5]"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" /> Audience & Eligibility
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSeminar(s)}
                      className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </AdminCard>

        <AdminCard title="Create New Seminar / Event" subtitle="Publish a new seminar directly to the portal.">
          <form onSubmit={createSeminar} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Seminar Title"
              value={newSem.title}
              onChange={(e) => setNewSem({ ...newSem, title: e.target.value })}
              className="rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs"
            />
            <input
              type="date"
              value={newSem.event_date}
              onChange={(e) => setNewSem({ ...newSem, event_date: e.target.value })}
              className="rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs"
            />
            <input
              type="date"
              value={newSem.registration_end}
              onChange={(e) => setNewSem({ ...newSem, registration_end: e.target.value })}
              className="rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs"
            />
            <input
              type="number"
              placeholder="Fee (₹)"
              value={newSem.price}
              onChange={(e) => setNewSem({ ...newSem, price: e.target.value })}
              className="rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Venue Label"
              value={newSem.venue_label}
              onChange={(e) => setNewSem({ ...newSem, venue_label: e.target.value })}
              className="rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={creatingSem}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-bold text-white hover:bg-[#0D5C4D]"
            >
              <Plus className="h-4 w-4" /> {creatingSem ? "Creating..." : "Create Seminar"}
            </button>
          </form>
        </AdminCard>
        {editingSem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/50 p-4 backdrop-blur-[2px]">
            <form onSubmit={saveEditSeminar} className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#D1E7E0] bg-white p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                <h3 className="font-serif text-lg font-bold text-[#0F172A]">Edit Seminar #{editingSem.id}</h3>
                <button type="button" onClick={() => setEditingSem(null)} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#D1E7E0]">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold">Seminar Title</label>
                  <input type="text" required value={editingSem.title || ""} onChange={(e) => setEditingSem({ ...editingSem, title: e.target.value })} className="w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Event Date</label>
                  <input type="date" value={editingSem.event_date || ""} onChange={(e) => setEditingSem({ ...editingSem, event_date: e.target.value })} className="w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Fee (₹)</label>
                  <input type="number" value={editingSem.price ?? 0} onChange={(e) => setEditingSem({ ...editingSem, price: e.target.value })} className="w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Registration Start</label>
                  <input type="date" value={editingSem.registration_start || ""} onChange={(e) => setEditingSem({ ...editingSem, registration_start: e.target.value })} className="w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Registration End</label>
                  <input type="date" value={editingSem.registration_end || ""} onChange={(e) => setEditingSem({ ...editingSem, registration_end: e.target.value })} className="w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Venue / Location</label>
                  <input type="text" value={editingSem.location_text || ""} onChange={(e) => setEditingSem({ ...editingSem, location_text: e.target.value })} className="w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Capacity</label>
                  <input type="number" value={editingSem.capacity ?? 500} onChange={(e) => setEditingSem({ ...editingSem, capacity: e.target.value })} className="w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Event Category / Type</label>
                  <input type="text" value={editingSem.event_category || "National Seminar"} onChange={(e) => setEditingSem({ ...editingSem, event_category: e.target.value })} className="w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Portal Year</label>
                  <input type="text" value={editingSem.portal_year || "2026"} onChange={(e) => setEditingSem({ ...editingSem, portal_year: e.target.value })} className="w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Check-in Allowed Date</label>
                  <input type="date" value={editingSem.checkin_date ? String(editingSem.checkin_date).slice(0, 10) : ""} onChange={(e) => setEditingSem({ ...editingSem, checkin_date: e.target.value })} className="w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Scans Required for Certificate</label>
                  <input type="number" min={0} value={editingSem.cert_scans_required ?? 1} onChange={(e) => setEditingSem({ ...editingSem, cert_scans_required: Number(e.target.value) })} className="w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs" />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold">WhatsApp Group / Invite URL</label>
                  <input type="url" placeholder="https://chat.whatsapp.com/..." value={editingSem.whatsapp_group_url || ""} onChange={(e) => setEditingSem({ ...editingSem, whatsapp_group_url: e.target.value })} className="w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs" />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold">Hero Image Path &amp; Flyer PDF Path</label>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input type="text" placeholder="/uploads/hero.jpg" value={editingSem.hero_image_path || ""} onChange={(e) => setEditingSem({ ...editingSem, hero_image_path: e.target.value })} className="w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs" />
                    <input type="text" placeholder="/uploads/flyer.pdf" value={editingSem.flyer_path || ""} onChange={(e) => setEditingSem({ ...editingSem, flyer_path: e.target.value })} className="w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs" />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold">Description</label>
                  <textarea rows={3} value={editingSem.description || ""} onChange={(e) => setEditingSem({ ...editingSem, description: e.target.value })} className="w-full rounded-xl border border-[#CBD5E1] p-3 text-xs" />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold">Terms and Conditions</label>
                  <textarea rows={2} value={editingSem.terms_conditions || ""} onChange={(e) => setEditingSem({ ...editingSem, terms_conditions: e.target.value })} className="w-full rounded-xl border border-[#CBD5E1] p-3 text-xs" />
                </div>
                <div className="sm:col-span-2 grid gap-2 sm:grid-cols-2 rounded-xl border border-[#D1E7E0] bg-[#F0FDFA] p-3">
                  <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input type="checkbox" checked={Boolean(editingSem.waiting_list_enabled)} onChange={(e) => setEditingSem({ ...editingSem, waiting_list_enabled: e.target.checked })} className="h-4 w-4 accent-[#0F766E]" />
                    Enable waiting list after registration closes
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input type="checkbox" checked={Boolean(editingSem.allow_application_edit)} onChange={(e) => setEditingSem({ ...editingSem, allow_application_edit: e.target.checked })} className="h-4 w-4 accent-[#0F766E]" />
                    Allow doctors to edit after submit
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input type="checkbox" checked={Boolean(editingSem.auto_confirm_registration)} onChange={(e) => setEditingSem({ ...editingSem, auto_confirm_registration: e.target.checked })} className="h-4 w-4 accent-[#0F766E]" />
                    Auto-confirm registrations
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input type="checkbox" checked={Boolean(editingSem.public_list_enabled)} onChange={(e) => setEditingSem({ ...editingSem, public_list_enabled: e.target.checked })} className="h-4 w-4 accent-[#0F766E]" />
                    Publish participant list on website
                  </label>
                  <div className="sm:col-span-2 pt-1">
                    <button
                      type="button"
                      onClick={() => { const sem = editingSem; setEditingSem(null); onOpenEligibility(sem); }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#0F766E] bg-white px-3 py-1.5 text-xs font-bold text-[#0F766E] hover:bg-[#ECFDF5]"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" /> Configure Who Can Register (Audience Eligibility)
                    </button>
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input type="checkbox" checked={Boolean(editingSem.checkin_enabled)} onChange={(e) => setEditingSem({ ...editingSem, checkin_enabled: e.target.checked ? 1 : 0 })} className="h-4 w-4 accent-[#0F766E]" />
                  Enable Gate QR Check-In
                </label>
                <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input type="checkbox" checked={editingSem.is_active !== 0} onChange={(e) => setEditingSem({ ...editingSem, is_active: e.target.checked ? 1 : 0 })} className="h-4 w-4 accent-[#0F766E]" />
                  Seminar Active / Visible
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditingSem(null)} className="rounded-xl border border-[#0F766E] bg-white px-4 py-2 text-xs font-bold text-[#0F766E]">Cancel</button>
                <button type="submit" disabled={savingEdit} className="rounded-xl bg-[#0F766E] px-5 py-2 text-xs font-bold text-white hover:bg-[#0D5C4D]">
                  {savingEdit ? "Saving..." : "Save Event Changes"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // 2. ONLINE SEMINARS
  if (tab === "online-seminars") {
    return (
      <div className="space-y-5">
        <AdminCard
          title="Online Seminars & Virtual Meetings"
          subtitle="Manage Zoom/Meet OAuth settings, invites, and cloud recordings."
          right={
            <button
              type="button"
              onClick={async () => {
                const r = await fetch("/api/admin/online-seminar/test", { method: "POST", headers: portalHeaders(user) });
                const d = await r.json().catch(() => ({}));
                onToast(d?.message || (r.ok ? "Online seminar connection OK." : d?.error || "Connection test failed."));
              }}
              className="rounded-xl bg-[#0F766E] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0D5C4D]"
            >
              Test Connection
            </button>
          }
        >
          <AdminDataTable
            rows={onlineInvites.rows}
            loading={onlineInvites.loading}
            error={onlineInvites.error}
            onReload={onlineInvites.reload}
            emptyText="No online seminar invites created yet."
            columns={[
              { key: "id", label: "ID", render: (r) => <span className="font-mono font-bold text-[#0F766E]">#{r.id}</span> },
              { key: "title", label: "Session", render: (r) => r.title || r.seminar_title || "-" },
              { key: "email", label: "Participant", render: (r) => r.email || r.full_name || "-" },
              { key: "status", label: "Status", render: (r) => <StatusPill value={r.status || "active"} /> },
            ]}
          />
          {onlineSettings.data && (
            <pre className="max-h-48 overflow-auto rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-[11px] text-[#334155]">
              {JSON.stringify(onlineSettings.data, null, 2)}
            </pre>
          )}
        </AdminCard>
      </div>
    );
  }

  // 3. EVENT SCHEDULES
  if (tab === "event-schedules") {
    return (
      <div className="space-y-5">
        <AdminCard title="Add Schedule Session">
          <form onSubmit={addSchedule} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <select
              value={newSched.seminar_id}
              onChange={(e) => setNewSched({ ...newSched, seminar_id: e.target.value })}
              className="rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs"
            >
              {seminars.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
            </select>
            <input type="text" required placeholder="Session Title" value={newSched.title} onChange={(e) => setNewSched({ ...newSched, title: e.target.value })} className="rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs" />
            <input type="text" placeholder="Speaker" value={newSched.speaker} onChange={(e) => setNewSched({ ...newSched, speaker: e.target.value })} className="rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs" />
            <input type="text" placeholder="Time (e.g. 10:00 AM)" value={newSched.start_time} onChange={(e) => setNewSched({ ...newSched, start_time: e.target.value })} className="rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs" />
            <button type="submit" className="rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-bold text-white hover:bg-[#0D5C4D]">Add Session</button>
          </form>
        </AdminCard>
        <AdminCard title="Event Schedules">
          <AdminDataTable
            rows={schedules.rows}
            loading={schedules.loading}
            error={schedules.error}
            onReload={schedules.reload}
            columns={[
              { key: "id", label: "ID", render: (r) => `#${r.id}` },
              { key: "title", label: "Session Title", render: (r) => <strong>{r.title || r.session_title}</strong> },
              { key: "speaker", label: "Speaker", render: (r) => r.speaker || r.speaker_name || "-" },
              { key: "start_time", label: "Time", render: (r) => [r.start_time, r.end_time].filter(Boolean).join(" – ") || "-" },
              {
                key: "actions",
                label: "Action",
                render: (r) => (
                  <button type="button" onClick={() => deleteSchedule(r.id)} className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700">
                    <Trash2 className="h-3 w-3" /> Delete
                  </button>
                ),
              },
            ]}
          />
        </AdminCard>
      </div>
    );
  }

  // 4. REGISTRATION FORM FIELDS & FEEDBACK FORM EDITOR
  if (tab === "reg-form" || tab === "feedback-form") {
    const src = tab === "reg-form" ? regForm : feedbackForm;
    const fields = Array.isArray(src.data?.fields) ? src.data.fields : src.rows;
    return (
      <AdminCard
        title={tab === "reg-form" ? "Registration Form Fields Configuration" : "Feedback Form Editor"}
        subtitle="Live active form schema from PostgreSQL."
      >
        {fields.length > 0 ? (
          <AdminDataTable
            rows={fields}
            loading={src.loading}
            error={src.error}
            onReload={src.reload}
            columns={[
              { key: "name", label: "Field Key", render: (r) => <span className="font-mono text-[#0F766E]">{r.name || r.key || r.id}</span> },
              { key: "label", label: "Label", render: (r) => <strong>{r.label || r.title || "-"}</strong> },
              { key: "type", label: "Type", render: (r) => r.type || "text" },
              { key: "required", label: "Required", render: (r) => <StatusPill value={r.required ? "Required" : "Optional"} /> },
            ]}
          />
        ) : (
          <pre className="max-h-96 overflow-auto rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs text-[#334155]">
            {JSON.stringify(src.data || {}, null, 2)}
          </pre>
        )}
      </AdminCard>
    );
  }

  // 5. SEMINAR FEEDBACK
  if (tab === "feedback") {
    return (
      <AdminCard
        title="Seminar Feedback Responses"
        right={
          <select
            value={selectedSemId}
            onChange={(e) => setSelectedSemId(e.target.value)}
            className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-bold"
          >
            {seminars.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
          </select>
        }
      >
        <AdminDataTable
          rows={feedback.rows}
          loading={feedback.loading}
          error={feedback.error}
          onReload={feedback.reload}
          columns={[
            { key: "id", label: "ID", render: (r) => `#${r.id}` },
            { key: "user", label: "Delegate", render: (r) => r.full_name || r.email || `User #${r.user_id}` },
            { key: "rating", label: "Rating", render: (r) => <strong>{r.overall_rating || r.rating || "-"}</strong> },
            { key: "comments", label: "Comments", render: (r) => r.comments || r.suggestions || "-" },
            { key: "created_at", label: "Submitted", render: (r) => formatDate(r.created_at) },
          ]}
        />
      </AdminCard>
    );
  }

  // 6. REVIEW APPLICATIONS
  if (tab === "applications") {
    return (
      <AdminCard title={`Review Applications (${applications.length})`} subtitle="Approve, reject, or inspect seminar registrations.">
        <AdminDataTable
          rows={applications}
          onReload={onRefreshCore}
          searchPlaceholder="Search delegate name, application no, email..."
          columns={[
            { key: "application_no", label: "App No", render: (r) => <span className="font-mono font-bold text-[#0F766E]">{r.application_no || `#${r.id}`}</span> },
            {
              key: "delegate",
              label: "Delegate",
              render: (r) => (
                <div>
                  <p className="font-bold text-[#0F172A]">{r.full_name || r.applicant_name || r.email || "Delegate"}</p>
                  <p className="text-[11px] text-[#64748B]">{r.email || r.phone || ""}</p>
                </div>
              ),
            },
            { key: "seminar_title", label: "Seminar", render: (r) => r.seminar_title || `Seminar #${r.seminar_id}` },
            { key: "status", label: "Status", render: (r) => <StatusPill value={r.status || "submitted"} /> },
            {
              key: "actions",
              label: "Actions",
              render: (r) => (
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => updateAppStatus(r.id, "approved")} className="rounded-lg bg-[#0F766E] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#0D5C4D]">Approve</button>
                  <button type="button" onClick={() => updateAppStatus(r.id, "rejected")} className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700">Reject</button>
                </div>
              ),
            },
          ]}
        />
      </AdminCard>
    );
  }

  // 7. PAYMENT FOLLOW-UP
  if (tab === "payment-followup") {
    return (
      <AdminCard title="Pending Payment Follow-Up Desk" subtitle="Track unpaid registrations and follow up with delegates.">
        <AdminDataTable
          rows={paymentFollowup.rows}
          loading={paymentFollowup.loading}
          error={paymentFollowup.error}
          onReload={paymentFollowup.reload}
          columns={[
            { key: "application_no", label: "App No", render: (r) => <span className="font-mono font-bold text-[#0F766E]">{r.application_no || `#${r.id}`}</span> },
            { key: "name", label: "Delegate", render: (r) => r.full_name || r.email || "-" },
            { key: "phone", label: "Contact", render: (r) => r.phone || r.email || "-" },
            { key: "status", label: "Status", render: (r) => <StatusPill value={r.status || "pending"} /> },
          ]}
        />
      </AdminCard>
    );
  }

  // 8. REVIEW CASE APPLICATIONS
  if (tab === "case-applications") {
    return (
      <AdminCard title="Review Case Presentation Applications" subtitle="Review clinical case submissions, blind codes, and status.">
        <AdminDataTable
          rows={caseApps.rows}
          loading={caseApps.loading}
          error={caseApps.error}
          onReload={caseApps.reload}
          columns={[
            { key: "blind_code", label: "Code", render: (r) => <span className="font-mono font-bold text-[#0F766E]">{r.blind_code || r.submission_code || `#${r.id}`}</span> },
            { key: "case_title", label: "Case Title", render: (r) => <strong>{r.case_title || r.title || "-"}</strong> },
            { key: "author", label: "Doctor", render: (r) => r.doctor_name || r.full_name || r.email || "-" },
            { key: "status", label: "Status", render: (r) => <StatusPill value={r.status || "submitted"} /> },
          ]}
        />
      </AdminCard>
    );
  }

  // 9. TRANSFER APPLICATIONS
  if (tab === "transfer") {
    return (
      <AdminCard title="Transfer Application Between Seminars" subtitle="Move an existing registration from one seminar to another.">
        <form onSubmit={runTransfer} className="grid gap-3 sm:grid-cols-3">
          <input
            type="text"
            required
            placeholder="Application No (e.g. APP-2026-...)"
            value={transferAppNo}
            onChange={(e) => setTransferAppNo(e.target.value)}
            className="rounded-xl border border-[#CBD5E1] px-3 py-2.5 text-xs"
          />
          <select
            required
            value={transferTargetSem}
            onChange={(e) => setTransferTargetSem(e.target.value)}
            className="rounded-xl border border-[#CBD5E1] px-3 py-2.5 text-xs"
          >
            <option value="">Select Target Seminar...</option>
            {seminars.map((s) => <option key={s.id} value={s.id}>{s.title} (#{s.id})</option>)}
          </select>
          <button type="submit" className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0D5C4D]">
            <ArrowRightLeft className="h-4 w-4" /> Transfer Application
          </button>
        </form>
      </AdminCard>
    );
  }

  // 10. BEHALF APPLICATIONS (DOCTOR / VOLUNTEER)
  if (tab === "behalf-doctor" || tab === "behalf-volunteer") {
    return (
      <AdminCard
        title={tab === "behalf-doctor" ? "Doctor Applications (Admin On-Behalf)" : "Volunteer Applications (Admin On-Behalf)"}
        subtitle="Lookup an existing doctor/user account to inspect prefill details or register on their behalf."
      >
        <form onSubmit={lookupBehalfUser} className="flex gap-2">
          <input
            type="text"
            value={behalfEmail}
            onChange={(e) => setBehalfEmail(e.target.value)}
            placeholder="Enter doctor email, phone, or User ID..."
            className="flex-1 rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs"
          />
          <button type="submit" className="rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-bold text-white hover:bg-[#0D5C4D]">
            Lookup Account
          </button>
        </form>
        {behalfFound && (
          <div className="rounded-xl border border-[#D1E7E0] bg-[#F0FDFA] p-4 text-xs space-y-1">
            <p className="font-bold text-[#0F172A] flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#0F766E]" /> Account Found
            </p>
            <pre className="mt-2 max-h-60 overflow-auto rounded-lg bg-white p-3 text-[11px]">{JSON.stringify(behalfFound, null, 2)}</pre>
          </div>
        )}
      </AdminCard>
    );
  }

  // 11. LIVE APPLICATION RADAR
  if (tab === "live-radar") {
    return (
      <AdminCard
        title="Live Application Radar"
        subtitle="Real-time active visitors and registration sessions across the portal."
        right={<span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-bold text-[#0F766E]"><Radio className="h-3.5 w-3.5" /> Live Telemetry</span>}
      >
        <AdminDataTable
          rows={liveRadar.rows}
          loading={liveRadar.loading}
          error={liveRadar.error}
          onReload={liveRadar.reload}
          emptyText="No active live sessions detected right now."
          columns={[
            { key: "session", label: "Visitor / User", render: (r) => r.email || r.full_name || r.visitor_id || r.ip || "-" },
            { key: "path", label: "Current Page", render: (r) => <span className="font-mono text-[#0F766E]">{r.path || r.page || "/"}</span> },
            { key: "city", label: "Location", render: (r) => [r.city, r.region, r.country].filter(Boolean).join(", ") || "-" },
            { key: "updated_at", label: "Last Seen", render: (r) => formatDate(r.updated_at || r.last_seen) },
          ]}
        />
      </AdminCard>
    );
  }

  return null;
}
