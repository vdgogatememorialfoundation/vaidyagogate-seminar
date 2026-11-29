"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Award,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Sparkles,
  UserPlus,
  Video,
  XCircle,
} from "lucide-react";
import {
  formatSeminarDate,
  getSeminarRegistrationState,
  resolveMediaUrl,
  type Seminar,
} from "@/lib/seminar-api";

type SeminarEx = Seminar & {
  event_category?: string | null;
  venue?: string | null;
  hero_image_path?: string | null;
  flyer_path?: string | null;
  banner_image?: string | null;
};

export default function LiveEventsSlider({
  seminars,
  fallbackBanner,
}: {
  seminars: SeminarEx[];
  fallbackBanner?: string;
}) {
  // Sort dynamically: open/upcoming events first, then most recent event_date
  const ordered = useMemo(() => {
    const list = Array.isArray(seminars) ? [...seminars] : [];
    return list.sort((a, b) => {
      const aOpen = getSeminarRegistrationState(a).open ? 1 : 0;
      const bOpen = getSeminarRegistrationState(b).open ? 1 : 0;
      if (aOpen !== bOpen) return bOpen - aOpen;
      const aTime = a.event_date ? new Date(a.event_date).getTime() : 0;
      const bTime = b.event_date ? new Date(b.event_date).getTime() : 0;
      return bTime - aTime;
    });
  }, [seminars]);

  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (ordered.length < 2 || paused) return;
    const t = setInterval(() => {
      setIdx((i) => (i + 1) % ordered.length);
    }, 6000);
    return () => clearInterval(t);
  }, [ordered.length, paused]);

  if (!ordered.length) {
    return (
      <div className="rounded-3xl border border-blue-100 bg-white p-6 shadow-lg shadow-[#0F294D]/10">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-bold text-burgundy">
          <Sparkles className="h-3.5 w-3.5" /> Upcoming Events
        </span>
        <h2 className="mt-4 font-serif text-2xl font-bold text-ink">
          New Seminars &amp; Workshops Coming Soon
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Upcoming national conferences, clinical workshops, and online CME programmes published by VGMF will appear here automatically.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <Link
            href="/doctor"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-burgundy px-4 py-2.5 text-xs font-bold text-white transition hover:bg-burgundy-dark"
          >
            Doctor Portal
          </Link>
          <Link
            href="/agenda"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-ink transition hover:border-burgundy"
          >
            Event Agenda
          </Link>
        </div>
      </div>
    );
  }

  const ev = ordered[idx] || ordered[0];
  const reg = getSeminarRegistrationState(ev);
  const evImg = ev.hero_image_path || ev.flyer_path || ev.banner_image || fallbackBanner || "";
  const category = (ev.event_category || "").trim() || "Official Event";

  const prev = () => setIdx((i) => (i - 1 + ordered.length) % ordered.length);
  const next = () => setIdx((i) => (i + 1) % ordered.length);

  return (
    <div
      className="overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-lg shadow-[#0F294D]/10"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Top dynamic header bar */}
      <div className="flex items-center justify-between gap-2 border-b border-blue-100 bg-[#0F294D] px-5 py-3 text-white">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span className="text-[11px] font-bold uppercase tracking-widest">
            {reg.open ? "Open for Registration" : "Events & Programmes"}
          </span>
          {ordered.length > 1 && (
            <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold">
              {idx + 1} / {ordered.length}
            </span>
          )}
        </div>

        {ordered.length > 1 && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous event"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white hover:text-[#0F294D]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next event"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white hover:text-[#0F294D]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Optional event image */}
      {evImg && (
        <div className="relative border-b border-blue-100 bg-[#F8FAFC]">
          <img
            src={resolveMediaUrl(evImg)}
            alt={ev.title || "VGMF Event Banner"}
            className="max-h-56 w-full object-cover object-center"
          />
        </div>
      )}

      {/* Dynamic Event Body */}
      <div className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
              reg.open ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-700"
            }`}
          >
            {reg.open ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
            {reg.label}
          </span>
          <span className="rounded-full border border-blue-200 bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-bold text-burgundy">
            {category}
          </span>
        </div>

        <h2 className="mt-3.5 font-serif text-2xl font-bold text-ink">
          {ev.title}
        </h2>

        <p className="mt-2 line-clamp-2 text-sm text-slate-600">
          {ev.description || "Official academic programme hosted by Vaidya Gogate Memorial Foundation."}
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl border border-slate-100 bg-[#F8FAFC] p-3.5 text-xs">
          <div>
            <p className="flex items-center gap-1 text-slate-500">
              <Calendar className="h-3.5 w-3.5 text-burgundy" /> Event Date
            </p>
            <p className="mt-0.5 font-bold text-ink">{formatSeminarDate(ev.event_date)}</p>
          </div>
          <div>
            <p className="flex items-center gap-1 text-slate-500">
              <MapPin className="h-3.5 w-3.5 text-burgundy" /> {ev.venue ? "Venue" : "Access"}
            </p>
            <p className="mt-0.5 truncate font-bold text-burgundy">
              {ev.venue || (reg.open ? "Delegate Registration" : "Videos · Certificates")}
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {reg.open ? (
            <>
              <Link
                href={`/doctor?register=${ev.id}`}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-burgundy px-4 py-2.5 text-xs font-bold text-white transition hover:bg-burgundy-dark"
              >
                <UserPlus className="h-4 w-4" /> Register Now
              </Link>
              <Link
                href="/agenda"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-ink transition hover:border-burgundy hover:text-blue-700"
              >
                <Calendar className="h-4 w-4 text-burgundy" /> Event Agenda
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/doctor?tab=videos"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-ink transition hover:border-burgundy hover:text-blue-700"
              >
                <Video className="h-4 w-4 text-burgundy" /> Recordings
              </Link>
              <Link
                href="/doctor?tab=certificate"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-burgundy px-4 py-2.5 text-xs font-bold text-white transition hover:bg-burgundy-dark"
              >
                <Award className="h-4 w-4" /> Certificates
              </Link>
            </>
          )}
        </div>

        {/* Slide dots when multiple events exist */}
        {ordered.length > 1 && (
          <div className="mt-4 flex items-center justify-center gap-1.5">
            {ordered.map((item, i) => (
              <button
                key={item.id ?? i}
                type="button"
                onClick={() => setIdx(i)}
                aria-label={`Show event ${i + 1}: ${item.title}`}
                className={`h-2 rounded-full transition-all ${
                  i === idx ? "w-6 bg-burgundy" : "w-2 bg-slate-300 hover:bg-slate-400"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
