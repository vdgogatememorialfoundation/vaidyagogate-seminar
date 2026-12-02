"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertCircle, FileText, Loader2, Package, Search, Ticket } from "lucide-react";

type Track = {
  type?: "seminar" | "case" | "support_ticket";
  error?: string;
  applicationNo?: string;
  ticketRef?: string;
  status?: string;
  seminarTitle?: string;
  programTitle?: string;
  category?: string;
  subject?: string;
  eventDate?: string;
  createdAt?: string;
  updatedAt?: string;
  participant?: { name?: string; portalId?: string };
};

type Stage = { label: string; caption?: string };

const SEMINAR_STAGES: Stage[] = [
  { label: "Application submitted" },
  { label: "Approved & paid" },
  { label: "E-ticket issued" },
  { label: "Checked in" },
  { label: "Certificate issued" },
];
const CASE_STAGES: Stage[] = [
  { label: "Case submitted" },
  { label: "Under jury review" },
  { label: "Judged" },
  { label: "Result announced" },
];
const TICKET_STAGES: Stage[] = [{ label: "Ticket raised" }, { label: "In progress" }, { label: "Resolved" }];

const STOPPED = /cancel|expired|reject|withdrawn|disqualif|refund|failed/;

function seminarStep(st: string) {
  if (st === "certificate_issued") return 4;
  if (["checked_in", "attended", "completed"].includes(st)) return 3;
  if (["e_ticket_issued", "confirmed", "ticket_issued"].includes(st)) return 2;
  if (["approved", "paid", "payment_received", "registered"].includes(st)) return 1;
  return 0;
}
function caseStep(st: string) {
  if (/winner|selected|shortlist|result|awarded|not_selected/.test(st)) return 3;
  if (st === "judged" || st === "scored" || st === "evaluated") return 2;
  if (/review|assigned|judging/.test(st)) return 1;
  return 0;
}
function ticketStep(st: string) {
  if (/resolved|closed/.test(st)) return 2;
  if (/progress|open|replied|assigned/.test(st)) return st === "open" ? 0 : 1;
  return 0;
}

const pretty = (s?: string) =>
  String(s || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

function fmt(d?: string) {
  if (!d) return "";
  const t = new Date(d);
  if (Number.isNaN(t.getTime())) return "";
  return t.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
}

function HorizontalTrack({ stages, current, stopped }: { stages: Stage[]; current: number; stopped: boolean }) {
  const n = stages.length;
  const target = n > 1 ? Math.round((current / (n - 1)) * 100) : 100;
  const [fill, setFill] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setFill(target), 150);
    return () => clearTimeout(t);
  }, [target]);
  const inset = `${50 / n}%`;
  const bar = stopped ? "bg-red-500" : "bg-emerald-500";
  return (
    <div className="overflow-x-auto pb-1">
      <div className="relative" style={{ minWidth: `${n * 96}px` }}>
        <div className="absolute top-[18px] h-1 rounded-full bg-slate-200" style={{ left: inset, right: inset }} />
        <div className="absolute top-[18px] h-1" style={{ left: inset, right: inset }}>
          <div className={`h-full rounded-full ${bar} transition-[width] ease-out`} style={{ width: `${fill}%`, transitionDuration: "1500ms" }} />
        </div>
        <ol className="relative grid items-start" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
          {stages.map((st, i) => {
            const done = i <= current;
            const isCurrent = i === current;
            return (
              <li key={st.label} className="flex flex-col items-center px-1">
                <span
                  className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full border-[3px] shadow-sm transition-all duration-700 ${
                    done
                      ? stopped && isCurrent
                        ? "border-red-500 bg-red-500 text-white"
                        : "border-emerald-500 bg-emerald-500 text-white"
                      : "border-slate-200 bg-white text-slate-400"
                  } ${isCurrent ? (stopped ? "ring-4 ring-red-100 ring-offset-2" : "ring-4 ring-emerald-200 ring-offset-2") : ""}`}
                  style={{ transitionDelay: `${i * 350}ms` }}
                >
                  {done ? (
                    stopped && isCurrent ? (
                      <AlertCircle className="h-5 w-5" />
                    ) : (
                      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="3">
                        <path d="m5 12 5 5 9-10" />
                      </svg>
                    )
                  ) : (
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  )}
                </span>
                <span className={`mt-2.5 text-center text-[12.5px] font-bold leading-tight ${isCurrent ? (stopped ? "text-red-700" : "text-emerald-700") : done ? "text-slate-900" : "text-slate-400"}`}>
                  {st.label}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

export default function ApplicationLookupClient({ initialQuery = "" }: { initialQuery?: string }) {
  const [q, setQ] = useState(initialQuery);
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState<Track | null>(null);
  const [error, setError] = useState("");

  async function lookup(value: string) {
    const v = value.trim();
    if (!v) return;
    setBusy(true);
    setError("");
    setData(null);
    try {
      const res = await fetch(`/api/public/support/track?q=${encodeURIComponent(v)}`, { cache: "no-store" });
      const json: Track = await res.json().catch(() => ({ error: "Could not read the tracking response." }));
      if (!res.ok || json.error) setError(json.error || "No matching application found.");
      else setData(json);
    } catch {
      setError("Could not reach the tracking server. Please try again.");
    } finally {
      setBusy(false);
    }
    if (typeof window !== "undefined") {
      const u = new URL(window.location.href);
      u.searchParams.set("q", v);
      window.history.replaceState(null, "", u.toString());
    }
  }

  useEffect(() => {
    if (initialQuery) void lookup(initialQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const st = String(data?.status || "").toLowerCase();
  const stopped = STOPPED.test(st);
  const stages = data?.type === "case" ? CASE_STAGES : data?.type === "support_ticket" ? TICKET_STAGES : SEMINAR_STAGES;
  const step = data?.type === "case" ? caseStep(st) : data?.type === "support_ticket" ? ticketStep(st) : seminarStep(st);
  const title =
    data?.type === "case"
      ? data.programTitle || "Case Presentation"
      : data?.type === "support_ticket"
        ? data.subject || "Support ticket"
        : data?.seminarTitle || "Seminar registration";
  const kindLabel = data?.type === "case" ? "Case presentation" : data?.type === "support_ticket" ? "Support ticket" : "Seminar application";
  const ref = data?.applicationNo || data?.ticketRef || "";
  const portalHref = data?.type === "case" ? "/doctor?tab=case-track" : data?.type === "support_ticket" ? "/doctor?tab=support" : "/doctor?tab=applications";
  const tone = stopped ? "bg-red-50 text-red-700 ring-red-200" : step === stages.length - 1 ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-[#F7F3EA] text-burgundy ring-gold/40";

  return (
    <section className="bg-[#FBF8F1] pb-10">
      <section className="border-b border-border bg-gradient-to-br from-white via-[#FBF8F1] to-[#F7F3EA] py-12 text-ink">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-burgundy/20 bg-burgundy/5 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-burgundy">
            <Search className="h-3.5 w-3.5" /> Track Application
          </span>
          <h1 className="mt-4 font-serif text-3xl font-bold sm:text-4xl">Application Tracker</h1>
          <p className="mt-2 text-sm text-slate-600">
            Track your seminar registration, case presentation entry or support ticket with its application or ticket number.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 pt-8 sm:px-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void lookup(q);
          }}
          className="rounded-3xl border border-border bg-white p-5 shadow-sm sm:p-6"
        >
          <label htmlFor="track-q" className="block text-xs font-bold uppercase tracking-wider text-slate-500">
            Application / ticket number
          </label>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="track-q"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="e.g. 544023731454"
                inputMode="text"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pl-10 pr-4 text-sm text-ink outline-none focus:border-burgundy focus:bg-white"
              />
            </div>
            <button
              type="submit"
              disabled={busy || !q.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-burgundy px-6 py-3 text-sm font-bold text-white hover:bg-burgundy-dark disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} Track
            </button>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Your application number is in your confirmation email and in the Doctor Portal.
          </p>
        </form>

        {error && (
          <div className="mt-5 flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {data && !error && (
          <article className="mt-6 overflow-hidden rounded-3xl border border-border bg-white shadow-sm">
            <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border bg-gradient-to-br from-white to-[#F7F3EA] px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-gold">
                  {data.type === "case" ? <FileText className="h-3.5 w-3.5" /> : <Ticket className="h-3.5 w-3.5" />} {kindLabel}
                </p>
                <h2 className="mt-1 font-serif text-xl font-bold text-ink">{title}</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {ref ? <>No. <span className="font-mono font-bold text-ink">{ref}</span></> : null}
                  {data.participant?.name ? <> · {data.participant.name}</> : null}
                  {data.category ? <> · {pretty(data.category)}</> : null}
                </p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ring-1 ${tone}`}>{pretty(data.status) || "Submitted"}</span>
            </header>
            <div className="px-5 py-6 sm:px-6">
              <HorizontalTrack stages={stages} current={step} stopped={stopped} />
              {stopped && (
                <p className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm font-semibold text-red-700">
                  This {kindLabel.toLowerCase()} is {pretty(data.status).toLowerCase()}. Contact support if you think this is a mistake.
                </p>
              )}
              <dl className="mt-6 grid gap-3 text-sm sm:grid-cols-3">
                {data.eventDate && (
                  <div className="rounded-2xl bg-[#FBF8F1] p-3.5">
                    <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Event date</dt>
                    <dd className="mt-1 font-semibold text-ink">{fmt(data.eventDate)}</dd>
                  </div>
                )}
                {data.createdAt && (
                  <div className="rounded-2xl bg-[#FBF8F1] p-3.5">
                    <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Submitted</dt>
                    <dd className="mt-1 font-semibold text-ink">{fmt(data.createdAt)}</dd>
                  </div>
                )}
                {data.updatedAt && (
                  <div className="rounded-2xl bg-[#FBF8F1] p-3.5">
                    <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Last update</dt>
                    <dd className="mt-1 font-semibold text-ink">{fmt(data.updatedAt)}</dd>
                  </div>
                )}
              </dl>
              <div className="mt-6 flex flex-wrap gap-2.5">
                <Link href={portalHref} className="inline-flex items-center gap-1.5 rounded-xl bg-burgundy px-4 py-2.5 text-xs font-bold text-white hover:bg-burgundy-dark">
                  Open in Doctor Portal
                </Link>
                <Link href="/support" className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-white px-4 py-2.5 text-xs font-bold text-ink hover:border-burgundy">
                  Need help?
                </Link>
              </div>
            </div>
          </article>
        )}

        <div className="mt-8 flex flex-col gap-3 rounded-3xl border border-border bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-burgundy/10 text-burgundy">
              <Package className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-ink">Tracking a book order?</p>
              <p className="text-xs text-slate-500">Use your book order code and AWB or mobile number.</p>
            </div>
          </div>
          <Link href="/track-shipment" className="inline-flex items-center justify-center rounded-xl border border-burgundy px-4 py-2.5 text-xs font-bold text-burgundy hover:bg-burgundy hover:text-white">
            Track shipment
          </Link>
        </div>
      </section>
    </section>
  );
}
