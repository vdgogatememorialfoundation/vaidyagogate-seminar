"use client";

import { useEffect, useState } from "react";
import { Bell, CheckSquare, Download, Megaphone, MessageCircle, ScanLine, Timer, X } from "lucide-react";
import { PortalUser, portalHeaders } from "../PortalAuthHelper";
import { formatInr } from "./AdminApiPrimitives";

const btn = "inline-flex items-center gap-1.5 rounded-xl bg-[#8F2D2D] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#6A1F1F] disabled:opacity-50";
const btnMuted = "inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-bold text-[#0B1F3A] hover:bg-[#F8FAFC]";
const box = "rounded-2xl border border-[#E4D8C4] bg-white p-4";

function Stat({ label, value }: { label: string; value: any }) {
  return (
    <div className="rounded-xl border border-[#E4D8C4] bg-[#F7F3EA] p-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#5C5648]">{label}</p>
      <p className="mt-1 font-serif text-xl font-bold text-[#0B1F3A]">{value}</p>
    </div>
  );
}

const lc = (v: any) => String(v || "").toLowerCase();
const isPaid = (a: any) => ["paid", "captured", "success", "completed"].includes(lc(a.payment_status));

export default function AdminSeminarDashboard({ user, seminar, applications, onClose, onToast }: { user: PortalUser; seminar: any; applications: any[]; onClose: () => void; onToast: (s: string) => void }) {
  const id = seminar.id;
  const [checklist, setChecklist] = useState<any[] | null>(null);
  const [scans, setScans] = useState<any[] | null>(null);
  const [opsMsg, setOpsMsg] = useState("");
  const [notice, setNotice] = useState("");
  const [noticePdf, setNoticePdf] = useState<File | null>(null);
  const [posting, setPosting] = useState(false);
  const [q, setQ] = useState("");
  const h = portalHeaders(user);

  async function loadChecklist() {
    try {
      const r = await fetch(`/api/admin/seminars/${id}/event-checklist`, { headers: h, cache: "no-store" });
      const d = await r.json();
      setChecklist(r.ok ? d.items || [] : []);
    } catch { setChecklist([]); }
  }
  async function loadScans() {
    try {
      const r = await fetch(`/api/admin/seminars/${id}/scans`, { headers: h, cache: "no-store" });
      const d = await r.json();
      setScans(Array.isArray(d) ? d : d.scans || d.rows || []);
    } catch { setScans([]); }
  }
  useEffect(() => { loadChecklist(); loadScans(); const t = setInterval(loadScans, 20000); return () => clearInterval(t); }, [id]);

  async function toggle(item: any, done: boolean) {
    setChecklist((c) => (c || []).map((x) => (x.id === item.id ? { ...x, is_done: done ? 1 : 0 } : x)));
    await fetch(`/api/admin/seminars/${id}/event-checklist/${item.id}`, { method: "POST", headers: h, body: JSON.stringify({ adminUserId: user.id, done }) }).catch(() => {});
  }
  async function remind(type: "event_day" | "whatsapp_group") {
    const label = type === "whatsapp_group" ? "WhatsApp group invites" : "event-day reminders";
    if (!window.confirm(`Send ${label} to all paid ticket holders who have not received this yet?`)) return;
    setOpsMsg("Sending…");
    try {
      const r = await fetch(`/api/admin/seminars/${id}/event-reminders`, { method: "POST", headers: h, body: JSON.stringify({ type }) });
      const d = await r.json();
      setOpsMsg(r.ok ? `Sent ${d.sent || 0} of ${d.total || 0} ticket holders.` : d.error || "Failed");
    } catch (e: any) { setOpsMsg(e?.message || "Failed"); }
  }
  async function setCountdown() {
    const r = await fetch(`/api/admin/seminars/${id}/countdown`, { method: "POST", headers: h });
    const d = await r.json().catch(() => ({}));
    onToast(r.ok ? d.message || `${seminar.title} is now the main countdown.` : d.error || "Could not set countdown");
  }
  async function postNotice(e: React.FormEvent) {
    e.preventDefault();
    if (!notice.trim()) return;
    setPosting(true);
    const fd = new FormData();
    fd.append("seminar_id", String(id));
    fd.append("message", notice.trim());
    if (noticePdf) fd.append("pdf", noticePdf);
    try {
      const r = await fetch("/api/admin/notices", { method: "POST", headers: { "X-Acting-User-Id": String(user.id) }, body: fd });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Could not post notification");
      setNotice(""); setNoticePdf(null);
      onToast("Notification posted for participants.");
    } catch (err: any) { onToast(err?.message || "Could not post notification"); }
    setPosting(false);
  }

  const apps = applications.filter((a) => String(a.seminar_id) === String(id));
  const pending = apps.filter((a) => ["submitted", "pending", "under_review", "pending_review"].includes(lc(a.status))).length;
  const approved = apps.filter((a) => ["approved", "in_progress", "confirmed", "ticket_issued", "completed"].includes(lc(a.status))).length;
  const pendingPay = apps.filter((a) => !isPaid(a) && !["rejected", "cancelled"].includes(lc(a.status))).length;
  const revenue = apps.filter(isPaid).reduce((s, a) => s + (Number(a.amount_paid ?? a.amount ?? a.fee ?? 0) || 0), 0);
  const cap = Number(seminar.capacity || seminar.max_seats || 0);
  const filled = apps.filter((a) => !["rejected", "cancelled"].includes(lc(a.status))).length;
  const shown = apps.filter((a) => !q.trim() || JSON.stringify(a).toLowerCase().includes(q.trim().toLowerCase()));
  const nameOf = (a: any) => a.full_name || [a.first_name, a.last_name].filter(Boolean).join(" ") || a.applicant_name || "";

  function downloadCsv() {
    const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [["Application No", "Name", "Email", "Phone", "Status", "Payment"], ...apps.map((a) => [a.application_no, nameOf(a), a.email, a.phone, a.status, a.payment_status])];
    const blob = new Blob([rows.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `participants-seminar-${id}.csv`;
    a.click();
  }
  function printList() {
    const w = window.open("", "_blank");
    if (!w) return;
    const rows = apps.map((a) => `<tr><td>${a.application_no || ""}</td><td>${nameOf(a)}</td><td>${a.email || ""}</td><td>${a.phone || ""}</td><td>${a.status || ""}</td></tr>`).join("");
    w.document.write(`<html><head><title>Participants — ${seminar.title}</title><style>body{font-family:sans-serif}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:6px;font-size:12px;text-align:left}</style></head><body><h2>${seminar.title} — Participants (${apps.length})</h2><table><tr><th>Application</th><th>Name</th><th>Email</th><th>Phone</th><th>Status</th></tr>${rows}</table></body></html>`);
    w.document.close();
    w.print();
  }

  return (
    <div className="space-y-4 rounded-2xl border-2 border-[#B8953A] bg-[#FFFDF8] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-mono text-[11px] font-bold text-[#8F2D2D]">Seminar #{id} · Dashboard</p>
          <h2 className="font-serif text-lg font-bold text-[#0B1F3A]">{seminar.title}</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btn} onClick={setCountdown}><Timer className="h-3.5 w-3.5" /> Set as Main Countdown</button>
          <button type="button" className={btnMuted} onClick={onClose}><X className="h-3.5 w-3.5" /> Close</button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <Stat label="Total applications" value={apps.length} />
        <Stat label="Pending review" value={pending} />
        <Stat label="Approved / in progress" value={approved} />
        <Stat label="Pending payments" value={pendingPay} />
        <Stat label="Total revenue" value={formatInr(revenue)} />
        <Stat label="Seats" value={cap ? `${filled} / ${cap}` : filled} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className={box}>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#0B1F3A]"><CheckSquare className="h-4 w-4" /> Event day checklist &amp; reminders</h3>
            <button type="button" className="text-xs font-semibold text-[#8F2D2D] underline" onClick={loadChecklist}>Refresh checklist</button>
          </div>
          {checklist === null ? <p className="text-xs text-[#5C5648]">Loading…</p> : checklist.length === 0 ? <p className="text-xs text-[#5C5648]">No checklist items.</p> : (
            <ul className="space-y-1.5">{checklist.map((it) => (
              <li key={it.id}><label className="flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" checked={!!Number(it.is_done)} onChange={(e) => toggle(it, e.target.checked)} className="h-4 w-4 accent-[#8F2D2D]" /> {it.label}</label></li>
            ))}</ul>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={btnMuted} onClick={() => remind("event_day")}><Bell className="h-3.5 w-3.5" /> Send event-day reminder</button>
            <button type="button" className={btnMuted} onClick={() => remind("whatsapp_group")}><MessageCircle className="h-3.5 w-3.5" /> Send WhatsApp group invite</button>
          </div>
          {opsMsg && <p className="mt-2 text-xs font-semibold text-[#0B1F3A]">{opsMsg}</p>}
        </div>

        <form onSubmit={postNotice} className={box}>
          <h3 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-[#0B1F3A]"><Megaphone className="h-4 w-4" /> Add notification for participants</h3>
          <textarea rows={3} value={notice} onChange={(e) => setNotice(e.target.value)} placeholder="Notification message" className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm" />
          <input type="file" accept="application/pdf" onChange={(e) => setNoticePdf(e.target.files?.[0] || null)} className="mt-2 block text-xs" />
          <button className={`${btn} mt-2`} disabled={posting || !notice.trim()}>{posting ? "Posting…" : "Post notification"}</button>
        </form>
      </div>

      <div className={box}>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#0B1F3A]">Applications for this seminar ({apps.length})</h3>
          <div className="flex flex-wrap gap-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" className="rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-xs" />
            <button type="button" className={btnMuted} onClick={downloadCsv}><Download className="h-3.5 w-3.5" /> Excel (CSV)</button>
            <button type="button" className={btnMuted} onClick={printList}><Download className="h-3.5 w-3.5" /> PDF / Print</button>
          </div>
        </div>
        <div className="max-h-[420px] overflow-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0"><tr className="border-b border-[#E4D8C4] bg-[#F7F3EA] text-[#6A1F1F]"><th className="px-2 py-2">Application</th><th className="px-2 py-2">Name</th><th className="px-2 py-2">Contact</th><th className="px-2 py-2">Status</th><th className="px-2 py-2">Payment</th></tr></thead>
            <tbody>{shown.slice(0, 300).map((a) => (
              <tr key={a.id} className="border-b border-[#F1EADC]"><td className="px-2 py-1.5 font-mono font-bold text-[#8F2D2D]">{a.application_no || `#${a.id}`}</td><td className="px-2 py-1.5">{nameOf(a)}</td><td className="px-2 py-1.5">{a.email}<br />{a.phone}</td><td className="px-2 py-1.5">{a.status}</td><td className="px-2 py-1.5">{a.payment_status || "—"}</td></tr>
            ))}</tbody>
          </table>
        </div>
      </div>

      <div className={box}>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#0B1F3A]"><ScanLine className="h-4 w-4" /> Live check-in logs</h3>
          <button type="button" className="text-xs font-semibold text-[#8F2D2D] underline" onClick={loadScans}>Refresh</button>
        </div>
        {scans === null ? <p className="text-xs text-[#5C5648]">Loading…</p> : scans.length === 0 ? <p className="text-xs text-[#5C5648]">No scans recorded yet.</p> : (
          <div className="max-h-[320px] overflow-auto">
            <table className="w-full text-left text-xs">
              <thead><tr className="border-b border-[#E4D8C4] bg-[#F7F3EA] text-[#6A1F1F]"><th className="px-2 py-2">Time</th><th className="px-2 py-2">Participant</th><th className="px-2 py-2">Scanned by</th></tr></thead>
              <tbody>{scans.map((s, i) => (
                <tr key={i} className="border-b border-[#F1EADC]">
                  <td className="px-2 py-1.5">{s.scan_time ? new Date(s.scan_time).toLocaleTimeString("en-IN") : "—"}</td>
                  <td className="px-2 py-1.5"><b>{s.user_id_string}</b> — {[s.first_name, s.last_name].filter(Boolean).join(" ")}<br /><span className="text-[#5C5648]">App: {s.application_no || "—"}</span></td>
                  <td className="px-2 py-1.5">{s.vol_first ? `${s.vol_first} ${s.vol_last || ""} (${s.scanner_user_id_string || ""})` : <span className="text-[#94A3B8]">System/Admin</span>}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
