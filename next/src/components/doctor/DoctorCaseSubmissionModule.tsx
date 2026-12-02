"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  Send,
  Upload,
  X,
  XCircle,
  AlertCircle,
} from "lucide-react";
import { formatSeminarDate } from "@/lib/seminar-api";
import VgmfVerticalPipeline, { buildCaseAppStages } from "@/components/tracking/VgmfVerticalPipeline";

export default function DoctorCaseSubmissionModule({
  userId,
  casePrograms,
  caseApps,
  activeTab,
  onSubmitted,
}: {
  userId: number;
  casePrograms: any[];
  caseApps: any[];
  activeTab: string;
  onSubmitted: () => void;
}) {
  const [selectedProg, setSelectedProg] = useState<any | null>(null);
  const [progDetail, setProgDetail] = useState<any | null>(null);
  const [loadingForm, setLoadingForm] = useState(false);
  const [formValues, setFormValues] = useState<Record<string, any>>({});
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const isWindowOpen = (cp: any) => {
    const now = Date.now();
    const s = cp.registration_start ? new Date(cp.registration_start).getTime() : null;
    const e = cp.registration_end ? new Date(cp.registration_end).getTime() : null;
    if (s && now < s) return { open: false, label: "Opens Soon" };
    if (e && now > e) return { open: false, label: "Applications Closed" };
    return { open: true, label: "Submissions Open" };
  };

  const openPrograms = casePrograms.filter((cp: any) => isWindowOpen(cp).open && Number(cp.is_active ?? 1) !== 0);

  async function openSubmissionForm(cp: any) {
    if (!cp || !isWindowOpen(cp).open) {
      setFeedback({ type: "err", text: "Applications are closed for this case presentation program." });
      return;
    }
    setSelectedProg(cp);
    setFeedback(null);
    setFiles([]);
    setLoadingForm(true);
    try {
      const [pRes, preRes] = await Promise.all([
        fetch(`/api/case/programs/${cp.id}`, { credentials: "include" }).then((r) => (r.ok ? r.json() : cp)).catch(() => cp),
        fetch(`/api/case/prefill/${userId}`, { credentials: "include" }).then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
      ]);
      const prog = pRes?.program || pRes || cp;
      setProgDetail(prog);
      const pf: any = (preRes as any)?.prefill || preRes || {};
      setFormValues({
        full_name: pf.full_name || [pf.fname, pf.mname, pf.lname].filter(Boolean).join(" ") || "",
        email: pf.email || "",
        phone: pf.phone || "",
        qualification: pf.qual || pf.qualification || "",
        college: pf.college || "",
        city: pf.city || "",
        case_title: "",
        abstract: "",
      });
    } finally {
      setLoadingForm(false);
    }
  }

  // Extract configured fields from program.form_config_json
  const fields: any[] = (() => {
    try {
      const raw = progDetail?.form_config_json
        ? typeof progDetail.form_config_json === "string"
          ? JSON.parse(progDetail.form_config_json)
          : progDetail.form_config_json
        : null;
      if (Array.isArray(raw?.fields) && raw.fields.length > 0) {
        return raw.fields.filter((f: any) => f.enabled !== false);
      }
    } catch {}
    return [
      { key: "full_name", label: "Full Name", type: "text", required: true },
      { key: "email", label: "Email Address", type: "email", required: true },
      { key: "phone", label: "Phone Number", type: "tel", required: true },
      { key: "case_title", label: "Clinical Case Title", type: "text", required: true },
      { key: "abstract", label: "Case Abstract / Summary", type: "textarea", required: true },
      { key: "files", label: "Upload Case PDF / Presentation / Supporting Files", type: "file", required: true },
    ];
  })();

  const nonFileFields = fields.filter((f) => f.type !== "file");
  const fileFields = fields.filter((f) => f.type === "file");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProg) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append("userId", String(userId));
      fd.append("caseProgramId", String(selectedProg.id));
      fd.append("formData", JSON.stringify(formValues));
      Object.entries(formValues).forEach(([k, v]) => {
        if (v !== undefined && v !== null) fd.append(k, String(v));
      });
      files.forEach((file) => fd.append("files", file));

      const res = await fetch("/api/case/submit", {
        method: "POST",
        credentials: "include",
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.error) {
        throw new Error(data.error || "Could not submit case presentation");
      }
      setFeedback({ type: "ok", text: "Case presentation submitted successfully!" });
      setSelectedProg(null);
      onSubmitted();
    } catch (err: any) {
      setFeedback({ type: "err", text: err.message || "Submission failed" });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div>
          <h3 className="font-serif text-lg font-bold text-ink">Case Presentation Competition</h3>
          <p className="text-xs text-slate-600">
            Submit your clinical case abstract &amp; PDF directly here or track jury evaluation status.
          </p>
        </div>
        {openPrograms.length > 0 && !selectedProg && (
          <button
            type="button"
            onClick={() => openSubmissionForm(openPrograms[0])}
            className="inline-flex items-center gap-1.5 rounded-xl bg-burgundy px-4 py-2.5 text-xs font-bold text-white hover:bg-burgundy-dark"
          >
            <Upload className="h-3.5 w-3.5" /> Submit Case Presentation
          </button>
        )}
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-bold ${
            feedback.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {feedback.type === "ok" ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Native Case Submission Form & File Uploader */}
      {selectedProg ? (
        <form onSubmit={handleSubmit} className="rounded-2xl border border-border bg-white p-6 shadow-sm">
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <span className="rounded-full bg-[#EFF6FF] px-3 py-0.5 text-[10px] font-bold uppercase text-burgundy">
                Official Case Submission Form
              </span>
              <h4 className="mt-1.5 font-serif text-xl font-bold text-ink">{selectedProg.title}</h4>
              <p className="text-xs text-slate-500">
                Window: {formatSeminarDate(selectedProg.registration_start)} — {formatSeminarDate(selectedProg.registration_end)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedProg(null)}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {loadingForm ? (
            <div className="py-12 text-center">
              <Loader2 className="mx-auto h-6 w-6 animate-spin text-burgundy" />
              <p className="mt-2 text-xs text-slate-500">Loading submission form fields…</p>
            </div>
          ) : (
            <div className="mt-5 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                {nonFileFields.map((f) => {
                  const val = formValues[f.key] ?? "";
                  return (
                    <div key={f.key} className={f.type === "textarea" ? "sm:col-span-2" : ""}>
                      <label className="block text-xs font-bold text-slate-700">
                        {f.label} {f.required && <span className="text-red-600">*</span>}
                      </label>
                      {f.type === "textarea" ? (
                        <textarea
                          rows={4}
                          required={Boolean(f.required)}
                          value={val}
                          onChange={(e) => setFormValues({ ...formValues, [f.key]: e.target.value })}
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-[#FBF8F1] p-3 text-xs text-ink outline-none focus:border-burgundy focus:bg-white"
                        />
                      ) : f.type === "select" && Array.isArray(f.options) ? (
                        <select
                          required={Boolean(f.required)}
                          value={val}
                          onChange={(e) => setFormValues({ ...formValues, [f.key]: e.target.value })}
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-[#FBF8F1] px-3 py-2 text-xs text-ink"
                        >
                          <option value="">— Select —</option>
                          {f.options.map((o: any) => (
                            <option key={o.value || o} value={o.value || o}>
                              {o.label || o}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type={f.type === "email" ? "email" : f.type === "date" ? "date" : "text"}
                          required={Boolean(f.required)}
                          value={val}
                          onChange={(e) => setFormValues({ ...formValues, [f.key]: e.target.value })}
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-[#FBF8F1] px-3 py-2 text-xs text-ink outline-none focus:border-burgundy focus:bg-white"
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* File Uploader */}
              <div className="rounded-2xl border border-dashed border-gold/60 bg-[#EFF6FF]/40 p-5">
                <p className="text-xs font-bold text-burgundy">
                  {fileFields.length > 0
                    ? fileFields.map((f) => f.label).join(" · ")
                    : "Upload Case PDF / Presentation / Supporting Documents"}
                </p>
                <p className="mt-1 text-[11px] text-slate-600">
                  Max {progDetail?.max_files_per_submission || 5} files (PDF, PPT/PPTX, DOC/DOCX, Video/Images).
                </p>
                <input
                  type="file"
                  multiple
                  onChange={(e) => setFiles(Array.from(e.target.files || []))}
                  className="mt-3 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#0B1F3A] file:px-3.5 file:py-2 file:text-xs file:font-bold file:text-white hover:file:bg-[#081A31]"
                />
                {files.length > 0 && (
                  <ul className="mt-2.5 space-y-1 text-xs text-slate-700">
                    {files.map((fl, i) => (
                      <li key={i} className="flex items-center gap-1.5 font-medium">
                        <FileText className="h-3.5 w-3.5 text-burgundy" /> {fl.name} ({Math.round(fl.size / 1024)} KB)
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setSelectedProg(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-burgundy px-5 py-2.5 text-xs font-bold text-white hover:bg-burgundy-dark disabled:opacity-60"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                  Submit Case Presentation
                </button>
              </div>
            </div>
          )}
        </form>
      ) : (
        activeTab === "abstract" && (
          <div className="grid gap-4 md:grid-cols-2">
            {casePrograms.map((cp: any) => {
              const win = isWindowOpen(cp);
              return (
                <div key={cp.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      win.open ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {win.open ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                    {win.label}
                  </span>
                  <h4 className="mt-2 font-serif text-lg font-bold text-ink">{cp.title}</h4>
                  <p className="mt-1 text-xs text-slate-500">
                    Window: {formatSeminarDate(cp.registration_start)} — {formatSeminarDate(cp.registration_end)}
                  </p>
                  {win.open ? (
                    <button
                      type="button"
                      onClick={() => openSubmissionForm(cp)}
                      className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-burgundy px-4 py-2 text-xs font-bold text-white transition hover:bg-burgundy-dark"
                    >
                      <Upload className="h-3.5 w-3.5" /> Apply Now
                    </button>
                  ) : (
                    <p className="mt-4 inline-flex items-center rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700">
                      {win.label === "Opens Soon" ? "Applications open soon" : "Applications closed for this program"}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )
      )}

      {/* Submitted Case Applications List */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h4 className="font-serif text-base font-bold text-ink">
          Your Submitted Case Applications ({caseApps.length})
        </h4>
        {caseApps.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">You have not submitted any case presentations yet.</p>
        ) : (
          <div className="mt-3 space-y-2.5">
            {caseApps.map((c: any) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-[#FBF8F1] p-3.5 text-xs">
                <div>
                  <p className="font-bold text-ink">{c.title || c.case_title || `Case Submission #${c.id}`}</p>
                  <p className="text-slate-500">
                    {c.program_title || "Case Presentation"} · {c.created_at ? formatSeminarDate(c.created_at) : ""}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-3 py-1 text-[11px] font-bold uppercase text-burgundy">
                  <Clock className="h-3 w-3" /> {c.status || "Submitted"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
