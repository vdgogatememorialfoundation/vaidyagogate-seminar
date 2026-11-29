"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, Loader2, PlayCircle, Upload, X } from "lucide-react";
import { formatSeminarDate, type DoctorUser } from "@/lib/seminar-api";

type Field = {
  key: string;
  label?: string;
  type?: string;
  step?: number;
  enabled?: boolean;
  required?: boolean;
  options?: { value: string; label?: string }[];
  onlyWhenAdvancedQual?: boolean;
  onlyWhenPgCollege?: boolean;
};

const ADV_QUALS = ["PG", "PG Student", "Practicing Vaidya", "Practitioner", "Faculty"];
const STEP_TITLES: Record<number, string> = { 1: "Personal details", 2: "Address", 3: "Qualification", 4: "College details" };
const INPUT =
  "w-full rounded-xl border border-[#E4D8C4] bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-burgundy focus:ring-2 focus:ring-burgundy/15";

function parseList(v: any): any[] {
  if (Array.isArray(v)) return v;
  if (typeof v === "string" && v.trim()) {
    try {
      const p = JSON.parse(v);
      return Array.isArray(p) ? p : [];
    } catch {
      return [];
    }
  }
  return [];
}

function cancellationSummary(raw: any): string {
  if (!raw) return "";
  try {
    const p = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!p || typeof p !== "object") return "";
    if (p.enabled === false) return "Self-cancellation is not available for this seminar. Contact the organizer if you need help.";
    const parts: string[] = [];
    parts.push(p.allowedUntil ? `You may cancel until ${formatSeminarDate(p.allowedUntil)} (IST).` : "You may cancel until the seminar day.");
    if (p.noRefundWithinDays != null) parts.push(`No refund within ${p.noRefundWithinDays} days of the event.`);
    (Array.isArray(p.tiers) ? p.tiers : []).forEach((t: any) => {
      if (t.minDaysBeforeEvent != null && t.refundPercent != null)
        parts.push(`${t.refundPercent}% refund if cancelling at least ${t.minDaysBeforeEvent} days before the event.`);
    });
    return parts.join(" ");
  } catch {
    return "";
  }
}

function videoEmbed(url: string): string | null {
  const u = String(url || "").trim();
  let m = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{6,})/i);
  if (m) return `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0`;
  m = u.match(/drive\.google\.com\/file\/d\/([\w-]+)/i);
  if (m) return `https://drive.google.com/file/d/${m[1]}/preview`;
  m = u.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (m) return `https://player.vimeo.com/video/${m[1]}`;
  return u || null;
}

export default function DoctorSeminarRegistration({
  seminar,
  user,
  onClose,
  onSubmitted,
}: {
  seminar: any;
  user: DoctorUser;
  onClose: () => void;
  onSubmitted: (r: { applicationNo?: string; waitlisted?: boolean }) => void;
}) {
  const sid = Number(seminar.id);
  const [fields, setFields] = useState<Field[]>([]);
  const [loadingCfg, setLoadingCfg] = useState(true);
  const [values, setValues] = useState<Record<string, string>>({});
  const [certFile, setCertFile] = useState<File | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [termsOk, setTermsOk] = useState(false);
  const [confirmOk, setConfirmOk] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showIntro, setShowIntro] = useState(!!seminar.intro_video_url);

  const events = parseList(seminar.sub_events || seminar.subEvents);
  const days = parseList(seminar.days);
  const dayMode = seminar.day_selection_mode === "optional" ? "optional" : "required";
  const [eventIds, setEventIds] = useState<number[]>([]);
  const [dayIds, setDayIds] = useState<number[]>(() => (dayMode === "required" ? days.map((d: any) => Number(d.id)) : []));

  const terms = String(seminar.terms_conditions || "").trim();
  const cancelText = cancellationSummary(seminar.cancellation_policy_json);
  const hasIntroStep = !!(terms || cancelText || events.length || days.length);

  useEffect(() => {
    let active = true;
    (async () => {
      const [cfg, prefill] = await Promise.all([
        fetch(`/api/registration-form-config?seminarId=${sid}`, { cache: "no-store" }).then((r) => r.json()).catch(() => ({})),
        fetch(`/api/doctor/registration-prefill/${user.id}?excludeSeminarId=${sid}`, { cache: "no-store" })
          .then((r) => r.json())
          .catch(() => ({})),
      ]);
      if (!active) return;
      setFields((Array.isArray(cfg?.fields) ? cfg.fields : []).filter((f: Field) => f && f.key && f.enabled !== false));
      const base: Record<string, string> = { country: "India" };
      const pf = prefill?.formData || {};
      Object.keys(pf).forEach((k) => {
        if (pf[k] != null && typeof pf[k] !== "object") base[k] = String(pf[k]);
      });
      if (!base.email && user.email) base.email = String(user.email);
      if (!base.phone && (user as any).phone) base.phone = String((user as any).phone);
      if (!base.fname && user.first_name) base.fname = String(user.first_name);
      if (!base.lname && user.last_name) base.lname = String(user.last_name);
      setValues(base);
      setLoadingCfg(false);
    })();
    return () => {
      active = false;
    };
  }, [sid, user]);

  const qual = values.qual || "";
  const visible = (f: Field) => {
    if (f.key === "agree_terms") return false;
    if (f.onlyWhenAdvancedQual && !ADV_QUALS.includes(qual)) return false;
    if ((f.onlyWhenPgCollege || ["cpin", "college", "ccity", "cstate"].includes(f.key)) && qual !== "PG") return false;
    return true;
  };

  const fieldSteps = useMemo(() => {
    const set = new Set<number>();
    fields.filter(visible).forEach((f) => set.add(Number(f.step || 1)));
    return Array.from(set).sort((a, b) => a - b);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fields, qual]);

  const steps: { id: string; title: string; num?: number }[] = [
    ...(hasIntroStep ? [{ id: "terms", title: "Terms & sessions" }] : []),
    ...fieldSteps.map((n) => ({ id: `s${n}`, title: STEP_TITLES[n] || `Step ${n}`, num: n })),
    { id: "preview", title: "Preview & submit" },
  ];
  const cur = steps[Math.min(stepIdx, steps.length - 1)];

  const set = (k: string, v: string) => setValues((p) => ({ ...p, [k]: v }));

  async function pinLookup(pinKey: "pin" | "cpin", pin: string) {
    if (!/^\d{6}$/.test(pin)) return;
    try {
      const d = await fetch(`/api/public/pincode-lookup?pin=${pin}`).then((r) => r.json());
      if (!d?.ok) return;
      const cityK = pinKey === "pin" ? "city" : "ccity";
      const stateK = pinKey === "pin" ? "state" : "cstate";
      setValues((p) => ({
        ...p,
        [cityK]: p[cityK] || d.cities?.[0] || "",
        [stateK]: p[stateK] || d.states?.[0] || "",
      }));
    } catch {}
  }

  function validateStep(): string | null {
    if (cur.id === "terms") {
      if ((terms || cancelText) && !termsOk) return "Please accept the terms and conditions to continue.";
      if (events.length && !eventIds.length) return "Select at least one session to attend.";
      if (days.length && dayMode === "optional" && !dayIds.length) return "Select at least one day to attend.";
      return null;
    }
    const n = cur.num;
    const list = n == null ? fields.filter(visible) : fields.filter((f) => visible(f) && Number(f.step || 1) === n);
    for (const f of list) {
      if (!f.required || f.key === "mname") continue;
      if (f.type === "file" || f.key === "certificate") {
        if (!certFile) return `Please upload: ${f.label || f.key}`;
        continue;
      }
      if (!String(values[f.key] || "").trim()) return `Please fill in: ${f.label || f.key}`;
      if (f.type === "email" && !/^\S+@\S+\.\S+$/.test(values[f.key])) return "Please enter a valid email address.";
    }
    return null;
  }

  function next() {
    const err = validateStep();
    setError(err || "");
    if (!err) {
      setStepIdx((i) => Math.min(i + 1, steps.length - 1));
      document.getElementById("doctor-reg-scroll")?.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  async function submit() {
    const err = validateStep();
    if (err) return setError(err);
    if (!confirmOk) return setError("Please confirm that the information is accurate.");
    setSubmitting(true);
    setError("");
    try {
      const formData: Record<string, any> = {};
      fields.forEach((f) => {
        if (f.key === "certificate" || f.type === "file") formData[f.key] = certFile ? certFile.name : "";
        else if (f.key !== "agree_terms") formData[f.key] = values[f.key] || "";
      });
      formData.agree_terms = "1";
      if (eventIds.length) formData.selected_event_ids = eventIds;
      if (dayIds.length) formData.selected_day_ids = dayIds;
      const fd = new FormData();
      fd.append("userId", String(user.id));
      if (user.user_id_string) fd.append("userIdString", String(user.user_id_string));
      fd.append("seminarId", String(sid));
      fd.append("formData", JSON.stringify(formData));
      fd.append("fieldOtpTokens", "{}");
      if (certFile) fd.append("certificate", certFile);
      const res = await fetch("/api/applications/submit", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || `Submission failed (HTTP ${res.status}).`);
      onSubmitted({ applicationNo: data.applicationNo, waitlisted: !!data.waitlisted });
    } catch (e: any) {
      setError(e.message || "Network error while submitting. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function renderField(f: Field) {
    const label = (
      <span className="mb-1.5 block text-xs font-bold text-ink">
        {f.label || f.key}
        {f.required && f.key !== "mname" ? <span className="text-burgundy"> *</span> : null}
      </span>
    );
    const t = (f.type || "text").toLowerCase();
    if (f.key === "certificate" || t === "file") {
      return (
        <label key={f.key} className="block sm:col-span-2">
          {label}
          <span className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-[#D9C9A8] bg-[#FBF8F1] px-4 py-3 text-sm text-[#5C5648] hover:border-burgundy">
            <Upload className="h-4 w-4 text-burgundy" />
            {certFile ? <span className="font-semibold text-ink">{certFile.name}</span> : "Upload PDF or image (max 10 MB)"}
            <input type="file" accept=".pdf,image/*" className="hidden" onChange={(e) => setCertFile(e.target.files?.[0] || null)} />
          </span>
        </label>
      );
    }
    if (t === "select") {
      return (
        <label key={f.key} className="block">
          {label}
          <select className={INPUT} value={values[f.key] || ""} onChange={(e) => set(f.key, e.target.value)}>
            <option value="">Select…</option>
            {(f.options || []).map((o) => (
              <option key={o.value} value={o.value}>
                {o.label || o.value}
              </option>
            ))}
          </select>
        </label>
      );
    }
    if (t === "textarea") {
      return (
        <label key={f.key} className="block sm:col-span-2">
          {label}
          <textarea rows={3} className={INPUT} value={values[f.key] || ""} onChange={(e) => set(f.key, e.target.value)} />
        </label>
      );
    }
    return (
      <label key={f.key} className="block">
        {label}
        <input
          type={t === "email" || t === "tel" || t === "date" || t === "number" ? t : "text"}
          className={INPUT}
          value={values[f.key] || ""}
          onChange={(e) => set(f.key, e.target.value)}
          onBlur={(e) => (f.key === "pin" || f.key === "cpin" ? pinLookup(f.key, e.target.value.trim()) : undefined)}
        />
      </label>
    );
  }

  const fee = Number(seminar.price ?? seminar.registration_fee ?? 0);
  const eventsTotal = events.filter((e: any) => eventIds.includes(Number(e.id))).reduce((s: number, e: any) => s + (Number(e.price) || 0), 0);
  const embed = seminar.intro_video_url ? videoEmbed(seminar.intro_video_url) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-ink/40 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex max-h-full w-full max-w-3xl flex-col overflow-hidden bg-[#FFFDF8] shadow-2xl sm:max-h-[92vh] sm:rounded-3xl sm:border sm:border-[#E4D8C4]">
        <div className="border-b border-[#E4D8C4] bg-gradient-to-br from-white to-[#F7F3EA] px-6 pb-4 pt-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-gold">Seminar registration</p>
              <h2 className="mt-1 font-serif text-2xl font-bold text-ink">{seminar.title}</h2>
              <p className="mt-1 text-xs text-[#5C5648]">
                {formatSeminarDate(seminar.event_date)}
                {seminar.venue_label || seminar.location_text ? ` · ${seminar.venue_label || seminar.location_text}` : ""}
                {fee > 0 ? ` · ₹${fee.toLocaleString("en-IN")}` : " · Free"}
              </p>
            </div>
            <button type="button" onClick={onClose} aria-label="Close" className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E4D8C4] bg-white text-ink hover:border-burgundy hover:text-burgundy">
              <X className="h-4 w-4" />
            </button>
          </div>
          <ol className="mt-4 flex gap-1.5">
            {steps.map((s, i) => (
              <li key={s.id} className="flex-1">
                <div className={`h-1.5 rounded-full ${i <= stepIdx ? "bg-burgundy" : "bg-[#E4D8C4]"}`} />
                <p className={`mt-1.5 hidden text-[10px] font-bold sm:block ${i === stepIdx ? "text-burgundy" : "text-[#8A8170]"}`}>{s.title}</p>
              </li>
            ))}
          </ol>
        </div>

        <div id="doctor-reg-scroll" className="flex-1 overflow-y-auto px-6 py-5">
          {loadingCfg ? (
            <div className="flex items-center justify-center py-16 text-sm text-[#5C5648]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-burgundy" /> Loading the registration form…
            </div>
          ) : showIntro && embed ? (
            <div>
              <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-ink">
                <PlayCircle className="h-5 w-5 text-burgundy" /> How to register
              </h3>
              <div className="mt-3 aspect-video overflow-hidden rounded-2xl border border-[#E4D8C4] bg-black">
                <iframe src={embed} title="How to register" className="h-full w-full" allow="autoplay; encrypted-media; fullscreen" allowFullScreen />
              </div>
            </div>
          ) : cur.id === "terms" ? (
            <div className="space-y-5">
              {terms && (
                <div>
                  <h3 className="font-serif text-lg font-bold text-ink">Terms &amp; conditions</h3>
                  <div className="mt-2 max-h-64 overflow-y-auto whitespace-pre-line rounded-2xl border border-[#E4D8C4] bg-white p-4 text-xs leading-relaxed text-[#3F3A30]">{terms}</div>
                </div>
              )}
              {cancelText && (
                <div className="rounded-2xl border border-[#E9D9B5] bg-[#FBF5E6] p-4 text-xs text-[#5C4A1F]">
                  <p className="font-bold text-ink">Cancellation policy</p>
                  <p className="mt-1">{cancelText}</p>
                </div>
              )}
              {events.length > 0 && (
                <div>
                  <h3 className="font-serif text-base font-bold text-ink">Choose session(s) to attend</h3>
                  <div className="mt-2 space-y-2">
                    {events.map((ev: any) => (
                      <label key={ev.id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#E4D8C4] bg-white p-3 text-sm hover:border-burgundy">
                        <input
                          type="checkbox"
                          className="mt-1 accent-[#8F2D2D]"
                          checked={eventIds.includes(Number(ev.id))}
                          onChange={(e) =>
                            setEventIds((p) => (e.target.checked ? [...p, Number(ev.id)] : p.filter((x) => x !== Number(ev.id))))
                          }
                        />
                        <span>
                          <strong className="text-ink">{ev.title}</strong>
                          <span className="block text-xs text-[#5C5648]">
                            {formatSeminarDate(ev.eventDate || ev.event_date)} · {ev.locationText || ev.location_text || "Venue TBD"}
                          </span>
                          <span className="text-xs font-bold text-burgundy">₹{Number(ev.price) || 0}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
              {days.length > 0 && (
                <div>
                  <h3 className="font-serif text-base font-bold text-ink">Event day(s)</h3>
                  <p className="mt-1 text-xs text-[#5C5648]">
                    {dayMode === "required"
                      ? `This event runs over ${days.length} day(s). All days are included, with one QR e-ticket per day.`
                      : "Choose which day(s) you will attend. Each day has its own QR e-ticket."}
                  </p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {days.map((d: any) => (
                      <label key={d.id} className="flex items-start gap-3 rounded-xl border border-[#E4D8C4] bg-white p-3 text-sm">
                        <input
                          type="checkbox"
                          className="mt-1 accent-[#8F2D2D]"
                          disabled={dayMode === "required"}
                          checked={dayIds.includes(Number(d.id))}
                          onChange={(e) => setDayIds((p) => (e.target.checked ? [...p, Number(d.id)] : p.filter((x) => x !== Number(d.id))))}
                        />
                        <span>
                          <strong className="text-ink">{d.title}</strong>
                          <span className="block text-xs text-[#5C5648]">{formatSeminarDate(d.dayDate || d.day_date)}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
              {(terms || cancelText) && (
                <label className="flex items-start gap-3 rounded-xl bg-[#F7F3EA] p-3 text-sm font-semibold text-ink">
                  <input type="checkbox" className="mt-1 accent-[#8F2D2D]" checked={termsOk} onChange={(e) => setTermsOk(e.target.checked)} />
                  I have read and accept the terms and conditions.
                </label>
              )}
            </div>
          ) : cur.id === "preview" ? (
            <div className="space-y-4">
              <h3 className="font-serif text-lg font-bold text-ink">Check your details</h3>
              <dl className="grid gap-x-6 gap-y-3 rounded-2xl border border-[#E4D8C4] bg-white p-5 text-sm sm:grid-cols-2">
                {fields.filter(visible).map((f) => (
                  <div key={f.key}>
                    <dt className="text-[11px] font-bold uppercase tracking-wide text-[#8A8170]">{f.label || f.key}</dt>
                    <dd className="mt-0.5 break-words font-medium text-ink">
                      {f.key === "certificate" || f.type === "file" ? certFile?.name || "—" : values[f.key] || "—"}
                    </dd>
                  </div>
                ))}
              </dl>
              {(fee > 0 || eventsTotal > 0) && (
                <div className="flex items-center justify-between rounded-2xl border border-[#E9D9B5] bg-[#FBF5E6] px-5 py-3 text-sm">
                  <span className="font-semibold text-[#5C4A1F]">Amount payable after submission</span>
                  <span className="font-serif text-xl font-bold text-burgundy">₹{(fee + eventsTotal).toLocaleString("en-IN")}</span>
                </div>
              )}
              <label className="flex items-start gap-3 rounded-xl bg-[#F7F3EA] p-3 text-sm font-semibold text-ink">
                <input type="checkbox" className="mt-1 accent-[#8F2D2D]" checked={confirmOk} onChange={(e) => setConfirmOk(e.target.checked)} />
                I confirm the information is accurate.
              </label>
            </div>
          ) : (
            <div>
              <h3 className="font-serif text-lg font-bold text-ink">{cur.title}</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {fields.filter((f) => visible(f) && Number(f.step || 1) === cur.num).map(renderField)}
              </div>
            </div>
          )}
          {error && <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700">{error}</p>}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[#E4D8C4] bg-white px-6 py-4">
          {showIntro && embed ? (
            <>
              <button type="button" onClick={onClose} className="rounded-full border border-[#E4D8C4] px-5 py-2.5 text-sm font-bold text-ink hover:border-burgundy">
                Close
              </button>
              <button type="button" onClick={() => setShowIntro(false)} className="inline-flex items-center gap-1.5 rounded-full bg-burgundy px-6 py-2.5 text-sm font-bold text-white hover:bg-burgundy-dark">
                Continue to registration <ChevronRight className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => (stepIdx === 0 ? onClose() : (setError(""), setStepIdx((i) => i - 1)))}
                className="inline-flex items-center gap-1 rounded-full border border-[#E4D8C4] px-5 py-2.5 text-sm font-bold text-ink hover:border-burgundy"
              >
                <ChevronLeft className="h-4 w-4" /> {stepIdx === 0 ? "Cancel" : "Back"}
              </button>
              {cur.id === "preview" ? (
                <button type="button" disabled={submitting || loadingCfg} onClick={submit} className="inline-flex items-center gap-2 rounded-full bg-burgundy px-6 py-2.5 text-sm font-bold text-white hover:bg-burgundy-dark disabled:opacity-60">
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Submit application
                </button>
              ) : (
                <button type="button" disabled={loadingCfg} onClick={next} className="inline-flex items-center gap-1.5 rounded-full bg-burgundy px-6 py-2.5 text-sm font-bold text-white hover:bg-burgundy-dark disabled:opacity-60">
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
