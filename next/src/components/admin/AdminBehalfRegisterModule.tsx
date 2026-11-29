"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Search, Ticket, UserCheck, UserPlus } from "lucide-react";

export default function AdminBehalfRegisterModule({
  seminars,
  adminId,
  volunteerMode = false,
  onRegistered,
  onToast,
}: {
  seminars: any[];
  adminId: number;
  volunteerMode?: boolean;
  onRegistered?: () => void;
  onToast: (msg: string) => void;
}) {
  const [seminarId, setSeminarId] = useState<string>(seminars[0] ? String(seminars[0].id) : "");
  const [fields, setFields] = useState<any[]>([]);
  const [formData, setFormData] = useState<Record<string, any>>({
    country: "India",
    agree_terms: "1",
  });
  const [lookupQ, setLookupQ] = useState("");
  const [lookupResults, setLookupResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [targetUserId, setTargetUserId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedResult, setSavedResult] = useState<any | null>(null);

  useEffect(() => {
    if (!seminarId && seminars[0]) setSeminarId(String(seminars[0].id));
  }, [seminars, seminarId]);

  useEffect(() => {
    const url = seminarId
      ? `/api/registration-form-config?seminarId=${encodeURIComponent(seminarId)}`
      : "/api/registration-form-config";
    fetch(url, { cache: "no-store", credentials: "include" })
      .then((r) => (r.ok ? r.json() : { fields: [] }))
      .then((d) => setFields(Array.isArray(d?.fields) ? d.fields.filter((f: any) => f.enabled !== false && f.type !== "file") : []))
      .catch(() => setFields([]));
  }, [seminarId]);

  async function lookupDoctor(e: React.FormEvent) {
    e.preventDefault();
    if (!lookupQ.trim()) return;
    setSearching(true);
    try {
      const res = await fetch(`/api/admin/users/lookup?q=${encodeURIComponent(lookupQ.trim())}`, {
        cache: "no-store",
        credentials: "include",
      });
      const data = await res.json();
      setLookupResults(Array.isArray(data) ? data : data?.users || []);
    } catch {
      setLookupResults([]);
    } finally {
      setSearching(false);
    }
  }

  async function selectUser(u: any) {
    const uid = Number(u.id || u.user_id);
    setTargetUserId(uid);
    setLookupResults([]);
    setFormData((prev) => ({
      ...prev,
      fname: u.first_name || u.fname || prev.fname || "",
      mname: u.middle_name || u.mname || prev.mname || "",
      lname: u.last_name || u.lname || prev.lname || "",
      email: u.email || prev.email || "",
      phone: u.phone || u.mobile || prev.phone || "",
      city: u.city || prev.city || "",
      state: u.state || prev.state || "",
    }));
    try {
      const res = await fetch(`/api/doctor/registration-prefill/${uid}`, { credentials: "include" });
      if (res.ok) {
        const pre = await res.json();
        const pf = pre?.prefill || pre?.formData || pre || {};
        setFormData((prev) => ({ ...prev, ...pf, country: pf.country || "India", agree_terms: "1" }));
      }
    } catch {}
    onToast(`Prefilled details for ${u.first_name || u.email} (#${uid}).`);
  }

  async function submitBehalf(e: React.FormEvent) {
    e.preventDefault();
    if (!seminarId) return onToast("Please select a seminar first.");
    setSaving(true);
    setSavedResult(null);
    try {
      const res = await fetch("/api/admin/registrations/upsert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          targetUserId,
          seminarId: Number(seminarId),
          formData: {
            ...formData,
            agree_terms: "1",
            ...(volunteerMode ? { volunteer_application: true } : {}),
          },
          adminUserId: adminId,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error || data.success === false) {
        throw new Error(data.error || "Registration failed");
      }
      setSavedResult(data);
      onToast(`Applicant registered! App #${data.applicationNo || data.registrationId || ""}`);
      if (onRegistered) onRegistered();
    } catch (err: any) {
      onToast(err.message || "Could not register applicant");
    } finally {
      setSaving(false);
    }
  }

  async function waiveAndIssueTicket() {
    if (!savedResult?.registrationId) return;
    const res = await fetch("/api/admin/payments/waive-and-ticket", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        registrationId: savedResult.registrationId,
        actingAdminId: adminId,
        note: volunteerMode ? "Admin volunteer registration (₹0)" : "Admin fee waiver",
      }),
    });
    const d = await res.json().catch(() => ({}));
    onToast(res.ok ? "Fee waived & E-Ticket issued!" : d.error || "Could not waive fee");
    if (onRegistered) onRegistered();
  }

  return (
    <div className="space-y-6">
      {/* Top Bar: Seminar Picker + Doctor Lookup */}
      <div className="grid gap-4 rounded-2xl border border-blue-100 bg-white p-5 shadow-xs lg:grid-cols-12">
        <div className="lg:col-span-5">
          <label className="text-xs font-bold uppercase tracking-wider text-burgundy">
            {volunteerMode ? "Volunteer Seminar" : "Select Seminar"}
          </label>
          <select
            value={seminarId}
            onChange={(e) => setSeminarId(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-bold text-ink"
          >
            {seminars.map((s) => (
              <option key={s.id} value={String(s.id)}>
                #{s.id} — {s.title}
              </option>
            ))}
          </select>
        </div>

        <form onSubmit={lookupDoctor} className="lg:col-span-7">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Lookup Existing Doctor (Optional — or fill form below for new applicant)
          </label>
          <div className="mt-1.5 flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={lookupQ}
                onChange={(e) => setLookupQ(e.target.value)}
                placeholder="Search by name, email, phone, or Portal ID..."
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2.5 pl-9 pr-3 text-xs outline-none focus:border-burgundy focus:bg-white"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="inline-flex items-center gap-1.5 rounded-xl bg-burgundy px-4 py-2 text-xs font-bold text-white hover:bg-burgundy-dark"
            >
              {searching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
              Lookup
            </button>
          </div>
          {lookupResults.length > 0 && (
            <div className="mt-2 max-h-44 overflow-y-auto rounded-xl border border-blue-200 bg-[#EFF6FF]/40 divide-y divide-blue-100">
              {lookupResults.slice(0, 8).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => selectUser(u)}
                  className="flex w-full items-center justify-between px-3.5 py-2 text-left text-xs hover:bg-blue-100/60"
                >
                  <span className="font-bold text-ink">{u.first_name} {u.last_name} ({u.email})</span>
                  <span className="font-mono text-[10px] text-burgundy">{u.phone || `#${u.id}`}</span>
                </button>
              ))}
            </div>
          )}
        </form>
      </div>

      {savedResult && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
          <div className="flex items-center gap-2.5 text-xs font-bold text-emerald-800">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <span>
              Registered Successfully! Application #{savedResult.applicationNo || savedResult.registrationId}
            </span>
          </div>
          <button
            type="button"
            onClick={waiveAndIssueTicket}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
          >
            <Ticket className="h-3.5 w-3.5" /> Waive Fee &amp; Issue E-Ticket (₹0)
          </button>
        </div>
      )}

      {/* Dynamic Registration Form (renders ALL enabled fields from /api/registration-form-config) */}
      <form onSubmit={submitBehalf} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <h2 className="font-serif text-xl font-bold text-ink">
              {volunteerMode ? "Register Volunteer on Behalf" : "Register Applicant on Behalf (Admin)"}
            </h2>
            <p className="text-xs text-slate-500">
              {targetUserId ? `Linked to existing Doctor account #${targetUserId}` : "Creates or links doctor account and submits seminar registration immediately."}
            </p>
          </div>
          {targetUserId && (
            <button
              type="button"
              onClick={() => {
                setTargetUserId(null);
                setFormData({ country: "India", agree_terms: "1" });
              }}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600"
            >
              Clear Linked User
            </button>
          )}
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {fields.map((f) => {
            if (f.key === "agree_terms") return null;
            const val = formData[f.key] ?? "";
            return (
              <div key={f.key} className={f.type === "textarea" ? "sm:col-span-2 lg:col-span-3" : ""}>
                <label className="block text-xs font-bold text-slate-700">
                  {f.label} {f.required && <span className="text-red-600">*</span>}
                </label>
                {f.type === "select" && Array.isArray(f.options) ? (
                  <select
                    required={Boolean(f.required && !f.onlyWhenAdvancedQual && !f.onlyWhenPgCollege)}
                    value={val}
                    onChange={(e) => setFormData({ ...formData, [f.key]: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs text-ink"
                  >
                    <option value="">— Select —</option>
                    {f.options.map((o: any) => (
                      <option key={o.value} value={o.value}>{o.label || o.value}</option>
                    ))}
                  </select>
                ) : f.type === "textarea" ? (
                  <textarea
                    rows={2}
                    required={Boolean(f.required)}
                    value={val}
                    onChange={(e) => setFormData({ ...formData, [f.key]: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] p-2.5 text-xs text-ink"
                  />
                ) : (
                  <input
                    type={f.type === "date" ? "date" : f.type === "email" ? "email" : "text"}
                    required={Boolean(f.required && !f.onlyWhenAdvancedQual && !f.onlyWhenPgCollege)}
                    value={val}
                    onChange={(e) => setFormData({ ...formData, [f.key]: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs text-ink outline-none focus:border-burgundy focus:bg-white"
                  />
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex justify-end border-t border-slate-100 pt-4">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-burgundy px-6 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-burgundy-dark disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : volunteerMode ? <UserCheck className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            {volunteerMode ? "Register Volunteer" : "Register Applicant"}
          </button>
        </div>
      </form>
    </div>
  );
}
