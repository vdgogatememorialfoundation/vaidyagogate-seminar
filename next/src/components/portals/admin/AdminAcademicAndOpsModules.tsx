"use client";

import { useState } from "react";
import { Award, Mail, QrCode, Search, CheckCircle2 } from "lucide-react";
import { PortalUser, portalHeaders } from "../PortalAuthHelper";
import { AdminCard, AdminDataTable, StatusPill, formatDate, formatInr, useAdminEndpoint } from "./AdminApiPrimitives";

interface Props {
  tab: string;
  user: PortalUser;
  onToast: (msg: string) => void;
}

export default function AdminAcademicAndOpsModules({ tab, user, onToast }: Props) {
  const [eticketQ, setEticketQ] = useState("");
  const [eticketRes, setEticketRes] = useState<any[]>([]);

  const videos = useAdminEndpoint(tab === "video-library" ? "/api/admin/videos" : null, user);
  const videoSettings = useAdminEndpoint(tab === "video-settings" ? "/api/admin/videos/settings" : null, user);
  const videoAnalytics = useAdminEndpoint(tab === "video-analytics" ? "/api/admin/videos/analytics" : null, user);
  const videoPrices = useAdminEndpoint(tab === "video-price" ? "/api/admin/videos/price-overrides" : null, user);

  const casePrograms = useAdminEndpoint(tab === "case-mgmt" ? "/api/admin/case/programs" : null, user);
  const caseResults = useAdminEndpoint(tab === "case-mgmt" ? "/api/admin/case/results" : null, user);
  const certs = useAdminEndpoint(tab === "certificates" ? "/api/admin/certificates/candidates" : null, user);
  const missingTickets = useAdminEndpoint(tab === "etickets" ? "/api/admin/e-tickets/missing-email" : null, user);
  const scannerLogs = useAdminEndpoint(tab === "scanner-logs" || tab === "live-scanner" ? "/api/admin/activity-logs" : null, user);
  const volunteers = useAdminEndpoint(tab === "volunteers" ? "/api/admin/volunteers" : null, user);
  const volAssigns = useAdminEndpoint(tab === "volunteer-assignments" ? "/api/admin/volunteer-assignments" : null, user);

  async function lookupEticket(e: React.FormEvent) {
    e.preventDefault();
    if (!eticketQ.trim()) return;
    const res = await fetch(`/api/admin/e-tickets/lookup?q=${encodeURIComponent(eticketQ.trim())}`, { headers: portalHeaders(user) });
    const d = await res.json().catch(() => ({}));
    setEticketRes(Array.isArray(d?.results) ? d.results : Array.isArray(d) ? d : []);
  }

  async function approveVolunteer(id: number) {
    const res = await fetch(`/api/admin/volunteers/${id}/approve`, { method: "POST", headers: portalHeaders(user) });
    const d = await res.json().catch(() => ({}));
    onToast(res.ok ? (d?.message || `Volunteer #${id} approved.`) : (d?.error || "Approve failed."));
    volunteers.reload();
  }

  async function dispatchAllCertificates() {
    const res = await fetch("/api/admin/certificates/dispatch-all", { method: "POST", headers: portalHeaders(user) });
    const d = await res.json().catch(() => ({}));
    onToast(d?.message || (res.ok ? "Certificate dispatch triggered." : "Dispatch failed."));
    certs.reload();
  }

  if (tab === "video-library") {
    return (
      <AdminCard title="Seminar Video Library" subtitle="Recorded sessions, access control, and pricing.">
        <AdminDataTable
          rows={videos.rows}
          loading={videos.loading}
          error={videos.error}
          onReload={videos.reload}
          columns={[
            { key: "id", label: "ID", render: (r) => `#${r.id}` },
            { key: "title", label: "Video Title", render: (r) => <strong>{r.title || r.name || "-"}</strong> },
            { key: "price", label: "Price (₹)", render: (r) => formatInr(r.price) },
            { key: "status", label: "Status", render: (r) => <StatusPill value={r.status || "published"} /> },
          ]}
        />
      </AdminCard>
    );
  }

  if (tab === "video-settings") {
    return (
      <AdminCard title="Video Library Settings" subtitle="DRM, playback limits, and access configuration.">
        <pre className="max-h-96 overflow-auto rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs">
          {JSON.stringify(videoSettings.data || {}, null, 2)}
        </pre>
      </AdminCard>
    );
  }

  if (tab === "video-analytics") {
    return (
      <AdminCard title="Video Watch Analytics" subtitle="Playback sessions and delegate engagement metrics.">
        {videoAnalytics.rows.length > 0 ? (
          <AdminDataTable
            rows={videoAnalytics.rows}
            loading={videoAnalytics.loading}
            onReload={videoAnalytics.reload}
            columns={[
              { key: "video", label: "Video", render: (r) => r.title || r.video_title || `#${r.video_id}` },
              { key: "user", label: "Viewer", render: (r) => r.email || r.full_name || `User #${r.user_id}` },
              { key: "views", label: "Views / Duration", render: (r) => String(r.watch_seconds || r.views || "-") },
            ]}
          />
        ) : (
          <pre className="max-h-96 overflow-auto rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs">
            {JSON.stringify(videoAnalytics.data || {}, null, 2)}
          </pre>
        )}
      </AdminCard>
    );
  }

  if (tab === "video-price") {
    return (
      <AdminCard title="Personal Video Price Overrides" subtitle="Custom per-delegate video pricing in ₹.">
        <AdminDataTable
          rows={videoPrices.rows}
          loading={videoPrices.loading}
          onReload={videoPrices.reload}
          columns={[
            { key: "user", label: "Delegate", render: (r) => r.email || r.full_name || `User #${r.user_id}` },
            { key: "price", label: "Override Price (₹)", render: (r) => <strong>{formatInr(r.price || r.override_price)}</strong> },
            { key: "updated", label: "Updated", render: (r) => formatDate(r.updated_at || r.created_at) },
          ]}
        />
      </AdminCard>
    );
  }

  if (tab === "case-mgmt") {
    return (
      <div className="space-y-5">
        <AdminCard title="Case Presentation Programs">
          <AdminDataTable
            rows={casePrograms.rows}
            loading={casePrograms.loading}
            onReload={casePrograms.reload}
            columns={[
              { key: "id", label: "ID", render: (r) => `#${r.id}` },
              { key: "title", label: "Program", render: (r) => <strong>{r.title || r.name}</strong> },
              { key: "status", label: "Status", render: (r) => <StatusPill value={r.status || "active"} /> },
            ]}
          />
        </AdminCard>
        <AdminCard title="Evaluation Results & Marksheet">
          <AdminDataTable
            rows={caseResults.rows}
            loading={caseResults.loading}
            onReload={caseResults.reload}
            columns={[
              { key: "code", label: "Blind Code", render: (r) => <span className="font-mono font-bold text-[#0F766E]">{r.blind_code || `#${r.id}`}</span> },
              { key: "title", label: "Case Title", render: (r) => r.case_title || r.title || "-" },
              { key: "score", label: "Avg Score", render: (r) => <strong>{r.avg_score ?? r.total_score ?? "-"}</strong> },
              { key: "winner", label: "Rank / Status", render: (r) => <StatusPill value={r.is_winner ? "Winner" : r.status || "Evaluated"} /> },
            ]}
          />
        </AdminCard>
      </div>
    );
  }

  if (tab === "certificates") {
    return (
      <AdminCard
        title="Certificate Management"
        subtitle="Manage eligible delegates and dispatch official seminar certificates."
        right={
          <button type="button" onClick={dispatchAllCertificates} className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0D5C4D]">
            <Award className="h-3.5 w-3.5" /> Dispatch Eligible Certificates
          </button>
        }
      >
        <AdminDataTable
          rows={certs.rows}
          loading={certs.loading}
          error={certs.error}
          onReload={certs.reload}
          columns={[
            { key: "name", label: "Delegate", render: (r) => <strong>{r.full_name || r.name || r.email}</strong> },
            { key: "app", label: "Application", render: (r) => <span className="font-mono text-[#0F766E]">{r.application_no || `#${r.registration_id || r.id}`}</span> },
            { key: "seminar", label: "Seminar", render: (r) => r.seminar_title || "-" },
            { key: "status", label: "Certificate", render: (r) => <StatusPill value={r.certificate_issued || r.issued ? "Issued" : "Eligible"} /> },
          ]}
        />
      </AdminCard>
    );
  }

  if (tab === "etickets") {
    return (
      <div className="space-y-5">
        <AdminCard
          title="E-Tickets Lookup & Dispatch"
          right={
            <button
              type="button"
              onClick={async () => {
                const r = await fetch("/api/admin/e-tickets/resend-missing", { method: "POST", headers: portalHeaders(user) });
                const d = await r.json().catch(() => ({}));
                onToast(d?.message || (r.ok ? "Resent missing E-Tickets." : "Resend failed."));
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0D5C4D]"
            >
              <Mail className="h-3.5 w-3.5" /> Resend Missing Tickets
            </button>
          }
        >
          <form onSubmit={lookupEticket} className="flex gap-2">
            <input
              type="text"
              value={eticketQ}
              onChange={(e) => setEticketQ(e.target.value)}
              placeholder="Search ticket number, delegate name, email, or phone..."
              className="flex-1 rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs"
            />
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-bold text-white hover:bg-[#0D5C4D]">
              <Search className="h-3.5 w-3.5" /> Search
            </button>
          </form>
          {eticketRes.length > 0 && (
            <AdminDataTable
              rows={eticketRes}
              columns={[
                { key: "code", label: "Ticket #", render: (r) => <span className="font-mono font-bold text-[#0F766E]">{r.ticket_number || r.ticket_code || `#${r.id}`}</span> },
                { key: "name", label: "Delegate", render: (r) => r.full_name || r.email || "-" },
                { key: "scanned", label: "Gate Status", render: (r) => <StatusPill value={r.is_scanned ? "Checked In" : "Issued"} /> },
              ]}
            />
          )}
          {missingTickets.rows.length > 0 && (
            <p className="text-xs font-semibold text-amber-800">Pending E-Ticket emails: {missingTickets.rows.length}</p>
          )}
        </AdminCard>
      </div>
    );
  }

  if (tab === "scanner-logs" || tab === "live-scanner") {
    const scanRows = scannerLogs.rows.filter((r) => /scan|check|ticket|gate/i.test(JSON.stringify(r)));
    return (
      <AdminCard
        title={tab === "live-scanner" ? "Live Check-In Board" : "Scanner Activity Logs"}
        subtitle="Real-time gate QR scans and venue attendance events."
        right={
          <a href="/scanner" className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0D5C4D]">
            <QrCode className="h-3.5 w-3.5" /> Open Gate Scanner
          </a>
        }
      >
        <AdminDataTable
          rows={scanRows.length ? scanRows : scannerLogs.rows}
          loading={scannerLogs.loading}
          onReload={scannerLogs.reload}
          columns={[
            { key: "action", label: "Event", render: (r) => <strong>{r.action || r.event_type || "Scan"}</strong> },
            { key: "actor", label: "Actor / User", render: (r) => r.user_email || r.actor_name || `#${r.user_id || "-"}` },
            { key: "details", label: "Details", render: (r) => String(r.details || r.message || "").slice(0, 100) || "-" },
            { key: "created_at", label: "Timestamp", render: (r) => formatDate(r.created_at) },
          ]}
        />
      </AdminCard>
    );
  }

  if (tab === "volunteers") {
    return (
      <AdminCard title="Volunteers Directory & Approvals">
        <AdminDataTable
          rows={volunteers.rows}
          loading={volunteers.loading}
          error={volunteers.error}
          onReload={volunteers.reload}
          columns={[
            { key: "code", label: "Vol Code", render: (r) => <span className="font-mono font-bold text-[#0F766E]">{r.volunteer_code || `#${r.id}`}</span> },
            { key: "name", label: "Volunteer", render: (r) => <strong>{r.full_name || r.name || r.email}</strong> },
            { key: "phone", label: "Contact", render: (r) => r.phone || r.email || "-" },
            { key: "status", label: "Status", render: (r) => <StatusPill value={r.status || "pending"} /> },
            {
              key: "action",
              label: "Action",
              render: (r) => (
                <button type="button" onClick={() => approveVolunteer(r.id)} className="inline-flex items-center gap-1 rounded-lg bg-[#0F766E] px-2.5 py-1 text-[11px] font-bold text-white">
                  <CheckCircle2 className="h-3 w-3" /> Approve
                </button>
              ),
            },
          ]}
        />
      </AdminCard>
    );
  }

  if (tab === "volunteer-assignments") {
    return (
      <AdminCard title="Volunteer Assignments" subtitle="Seminar duty assignments and volunteer passes.">
        <AdminDataTable
          rows={volAssigns.rows}
          loading={volAssigns.loading}
          error={volAssigns.error}
          onReload={volAssigns.reload}
          columns={[
            { key: "code", label: "Code", render: (r) => <span className="font-mono font-bold text-[#0F766E]">{r.volunteer_code || `#${r.id}`}</span> },
            { key: "volunteer", label: "Volunteer", render: (r) => r.full_name || r.email || "-" },
            { key: "seminar", label: "Seminar", render: (r) => r.seminar_title || `Seminar #${r.seminar_id}` },
            { key: "role", label: "Duty / Desk", render: (r) => r.role_title || r.desk || "General" },
            { key: "status", label: "Status", render: (r) => <StatusPill value={r.status || "approved"} /> },
          ]}
        />
      </AdminCard>
    );
  }

  return null;
}
