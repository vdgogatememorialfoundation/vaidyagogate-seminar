"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  Globe,
  MapPin,
  Radio,
  Sparkles,
  Timer,
  UserPlus,
  Video,
  XCircle,
} from "lucide-react";
import {
  getSeminarRegistrationState,
  resolveMediaUrl,
  type Seminar,
} from "@/lib/seminar-api";

export type DynamicSeminar = Seminar & {
  event_category?: string | null;
  venue_label?: string | null;
  location_text?: string | null;
  delivery_mode?: string | null;
  event_end_date?: string | null;
  schedule_label?: string | null;
  hero_image_path?: string | null;
  flyer_path?: string | null;
  banner_image?: string | null;
  is_countdown_active?: boolean | number | null;
};

interface CountdownParts {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  msLeft: number;
}

function parseTs(val?: string | null): number | null {
  if (!val) return null;
  const t = new Date(val).getTime();
  return Number.isNaN(t) ? null : t;
}

function getCountdown(targetMs: number | null, nowMs: number): CountdownParts | null {
  if (targetMs === null) return null;
  const diff = targetMs - nowMs;
  if (diff <= 0) return { days: "00", hours: "00", minutes: "00", seconds: "00", msLeft: diff };
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return {
    days: String(days).padStart(2, "0"),
    hours: String(hours).padStart(2, "0"),
    minutes: String(minutes).padStart(2, "0"),
    seconds: String(seconds).padStart(2, "0"),
    msLeft: diff,
  };
}

function fmtShort(val?: string | null): string {
  if (!val) return "TBA";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return val;
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  });
}

function TimerTile({
  label,
  targetIso,
  nowMs,
  doneLabel,
}: {
  label: string;
  targetIso?: string | null;
  nowMs: number;
  doneLabel: string;
}) {
  const targetMs = parseTs(targetIso);
  const cd = getCountdown(targetMs, nowMs);
  const isFuture = cd !== null && cd.msLeft > 0;

  return (
    <div
      className={`rounded-lg border px-2.5 py-2 ${
        isFuture
          ? "border-border bg-[#EFF6FF]/70"
          : "border-slate-200/80 bg-[#FBF8F1]"
      }`}
    >
      <div className="flex items-center justify-between gap-1">
        <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">
          {label}
        </span>
        {isFuture ? (
          <span className="inline-flex items-center gap-0.5 rounded bg-gold/15 px-1 py-0.5 text-[8px] font-bold uppercase text-burgundy-dark">
            <Timer className="h-2.5 w-2.5" /> Live
          </span>
        ) : targetMs ? (
          <span className="rounded bg-slate-200/70 px-1 py-0.5 text-[8px] font-bold uppercase text-slate-600">
            {doneLabel}
          </span>
        ) : null}
      </div>
      {isFuture && cd ? (
        <p className="mt-1 font-mono text-xs font-extrabold text-[#0B1F3A]">
          {cd.days}d {cd.hours}h {cd.minutes}m {cd.seconds}s
        </p>
      ) : (
        <p className="mt-1 text-[11px] font-bold text-ink">{fmtShort(targetIso)}</p>
      )}
    </div>
  );
}

function EventCompactBox({ ev, nowMs }: { ev: DynamicSeminar; nowMs: number }) {
  const reg = getSeminarRegistrationState(ev);
  const regStartMs = parseTs(ev.registration_start);
  const regEndMs = parseTs(ev.registration_end);
  const evStartMs = parseTs(ev.event_date);
  const evEndMs = parseTs(ev.event_end_date);

  let primaryPhase: { label: string; targetMs: number | null; tone: string } = {
    label: "Event Completed",
    targetMs: null,
    tone: "bg-[#0B1F3A]",
  };
  if (regStartMs && nowMs < regStartMs) {
    primaryPhase = { label: "Reg. Opens In", targetMs: regStartMs, tone: "bg-[#0B1F3A]" };
  } else if (regEndMs && nowMs < regEndMs && reg.open) {
    primaryPhase = { label: "Reg. Ends In", targetMs: regEndMs, tone: "bg-emerald-700" };
  } else if (evStartMs && nowMs < evStartMs) {
    primaryPhase = { label: "Event Starts In", targetMs: evStartMs, tone: "bg-[#0B1F3A]" };
  } else if (evEndMs && nowMs < evEndMs) {
    primaryPhase = { label: "Live · Ends In", targetMs: evEndMs, tone: "bg-burgundy" };
  }

  const primaryCd = getCountdown(primaryPhase.targetMs, nowMs);
  const venue = ev.venue_label || ev.location_text || "";
  const category = (ev.event_category || "").trim() || "Official Event";
  const isOnline = String(ev.delivery_mode || "").toLowerCase() === "online";
  const evImg = ev.hero_image_path || ev.flyer_path || ev.banner_image || "";

  return (
    <article className="flex w-full max-w-md flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-sm transition hover:border-burgundy/40 hover:shadow-md">
      {/* Compact Top Bar */}
      <div className={`px-4 py-2.5 text-white ${primaryPhase.tone}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest">
            {primaryCd && primaryCd.msLeft > 0 ? (
              <Radio className="h-3 w-3 animate-pulse text-emerald-300" />
            ) : (
              <Clock className="h-3 w-3 text-[#E9D9A6]" />
            )}
            {primaryPhase.label}
          </span>
          <span className="rounded-full bg-white/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider">
            {category}
          </span>
        </div>

        {primaryCd && primaryCd.msLeft > 0 && (
          <div className="mt-2 grid grid-cols-4 gap-1.5 text-center">
            {[
              { v: primaryCd.days, u: "D" },
              { v: primaryCd.hours, u: "H" },
              { v: primaryCd.minutes, u: "M" },
              { v: primaryCd.seconds, u: "S" },
            ].map((b) => (
              <div key={b.u} className="rounded-lg bg-white/10 py-1">
                <span className="font-mono text-sm font-extrabold">{b.v}</span>
                <span className="ml-0.5 text-[9px] font-semibold text-white/75">{b.u}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {evImg && (
        <div className="border-b border-slate-100 bg-[#FBF8F1]">
          <img src={resolveMediaUrl(evImg)} alt={ev.title} className="h-36 w-full object-cover" />
        </div>
      )}

      {/* Compact Card Body */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
              reg.open ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-700"
            }`}
          >
            {reg.open ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
            {reg.label}
          </span>
          <span className="inline-flex max-w-[175px] items-center gap-1 truncate text-[11px] font-semibold text-slate-500">
            {isOnline ? <Globe className="h-3 w-3 shrink-0 text-burgundy" /> : <MapPin className="h-3 w-3 shrink-0 text-burgundy" />}
            <span className="truncate">{isOnline ? "Online" : venue || "In-Person"}</span>
          </span>
        </div>

        <h3 className="mt-2.5 font-serif text-lg font-bold leading-snug text-ink">{ev.title}</h3>

        {ev.description && (
          <p className="mt-1 line-clamp-2 text-xs text-slate-600">{ev.description}</p>
        )}

        {/* Compact 2x2 Timers Box */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <TimerTile label="Reg. Start" targetIso={ev.registration_start} nowMs={nowMs} doneLabel="Started" />
          <TimerTile label="Reg. End" targetIso={ev.registration_end} nowMs={nowMs} doneLabel="Closed" />
          <TimerTile label="Event Start" targetIso={ev.event_date} nowMs={nowMs} doneLabel="Started" />
          <TimerTile label="Event End" targetIso={ev.event_end_date} nowMs={nowMs} doneLabel="Ended" />
        </div>

        {/* Compact Buttons */}
        <div className="mt-4 grid grid-cols-2 gap-2 pt-1">
          {reg.open ? (
            <>
              <Link
                href={`/doctor?register=${ev.id}`}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-burgundy px-3 py-2 text-xs font-bold text-white transition hover:bg-burgundy-dark"
              >
                <UserPlus className="h-3.5 w-3.5" />
                {ev.price ? `Register · ₹${ev.price}` : "Register"}
              </Link>
              <Link
                href="/agenda"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-ink transition hover:border-burgundy hover:text-burgundy"
              >
                <Calendar className="h-3.5 w-3.5 text-burgundy" /> Agenda
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/doctor?tab=videos"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-ink transition hover:border-burgundy hover:text-burgundy"
              >
                <Video className="h-3.5 w-3.5 text-burgundy" /> Recordings
              </Link>
              <Link
                href="/doctor?tab=certificate"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-burgundy px-3 py-2 text-xs font-bold text-white transition hover:bg-burgundy-dark"
              >
                <Award className="h-3.5 w-3.5" /> Certificates
              </Link>
            </>
          )}
        </div>
      </div>
    </article>
  );
}

export default function LiveEventsSection({
  initialSeminars,
}: {
  initialSeminars: DynamicSeminar[];
}) {
  const [seminars, setSeminars] = useState<DynamicSeminar[]>(initialSeminars || []);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/seminars", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (active && Array.isArray(data?.seminars)) {
          setSeminars(data.seminars);
        }
      } catch {}
    })();
    return () => {
      active = false;
    };
  }, []);

  const ordered = useMemo(() => {
    return [...seminars].sort((a, b) => {
      const aOpen = getSeminarRegistrationState(a).open ? 1 : 0;
      const bOpen = getSeminarRegistrationState(b).open ? 1 : 0;
      if (aOpen !== bOpen) return bOpen - aOpen;
      const aT = parseTs(a.event_date) || 0;
      const bT = parseTs(b.event_date) || 0;
      return bT - aT;
    });
  }, [seminars]);

  if (!ordered.length) return null;

  return (
    <section id="live-events" className="scroll-mt-28 border-b border-slate-200/80 bg-[#FBF8F1] py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-burgundy/20 bg-burgundy/5 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-burgundy">
              <Sparkles className="h-3.5 w-3.5" /> Live Events · {ordered.length}
            </span>
            <h2 className="mt-2 font-serif text-2xl font-bold text-ink sm:text-3xl">
              Events &amp; Live Countdowns
            </h2>
          </div>
          <Link
            href="/agenda"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-ink shadow-2xs transition hover:border-burgundy hover:text-burgundy"
          >
            <Calendar className="h-3.5 w-3.5 text-burgundy" /> Full Agenda
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {ordered.map((ev) => (
            <EventCompactBox key={ev.id} ev={ev} nowMs={nowMs} />
          ))}
        </div>
      </div>
    </section>
  );
}
