"use client";

import { useMemo, useState } from "react";
import { Calendar, Clock, MapPin, Mic2, Search, Coffee, List, Table as TableIcon, Sparkles } from "lucide-react";

export interface ScheduleSession {
  id: number | string;
  title?: string;
  description?: string | null;
  seminar_id?: number;
  seminar_title?: string;
  start_time?: string;
  end_time?: string;
  location?: string | null;
  speaker_name?: string | null;
  speaker_bio?: string | null;
}

function formatDateLabel(iso?: string) {
  if (!iso) return "TBA";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

function formatTimeRange(start?: string, end?: string) {
  const fmt = (v?: string) => {
    if (!v) return "";
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) return v;
    return d.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata",
    });
  };
  const s = fmt(start);
  const e = fmt(end);
  if (s && e) return `${s} – ${e}`;
  return s || e || "TBA";
}

function isBreakSession(name?: string | null) {
  return /break|breakfast|hi tea|lunch|registration/i.test(name || "");
}

export default function AgendaClient({
  sessions,
  pageTitle,
  pageSubtitle,
}: {
  sessions: ScheduleSession[];
  pageTitle: string;
  pageSubtitle: string;
}) {
  const dayKeys = useMemo(() => {
    const map = new Map<string, string>();
    sessions.forEach((s) => {
      const label = (s.title || formatDateLabel(s.start_time)).trim();
      if (!map.has(label)) map.set(label, formatDateLabel(s.start_time));
    });
    return Array.from(map.entries()).map(([label, dateStr]) => ({ label, dateStr }));
  }, [sessions]);

  const [selectedDay, setSelectedDay] = useState<string>("ALL");
  const [selectedSessionId, setSelectedSessionId] = useState<string>("");
  const [query, setQuery] = useState("");
  const [viewMode, setViewMode] = useState<"timeline" | "table">("timeline");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sessions.filter((s) => {
      const dayLabel = (s.title || formatDateLabel(s.start_time)).trim();
      if (selectedDay !== "ALL" && dayLabel !== selectedDay) return false;
      if (q) {
        const hay = [s.title, s.speaker_name, s.speaker_bio, s.location, s.description, s.seminar_title]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sessions, selectedDay, query]);

  const groupedByDay = useMemo(() => {
    const groups: { dayLabel: string; dateStr: string; location: string; items: ScheduleSession[] }[] = [];
    const byKey = new Map<string, { dayLabel: string; dateStr: string; location: string; items: ScheduleSession[] }>();
    filtered.forEach((s) => {
      const dayLabel = (s.title || formatDateLabel(s.start_time)).trim();
      if (!byKey.has(dayLabel)) {
        const g = {
          dayLabel,
          dateStr: formatDateLabel(s.start_time),
          location: s.location || "",
          items: [] as ScheduleSession[],
        };
        byKey.set(dayLabel, g);
        groups.push(g);
      }
      byKey.get(dayLabel)!.items.push(s);
    });
    return groups;
  }, [filtered]);

  const pickedSession = useMemo(
    () => sessions.find((s) => String(s.id) === selectedSessionId) || null,
    [sessions, selectedSessionId]
  );

  return (
    <main className="min-h-screen bg-[#F8FAFC] pb-20">
      {/* Header */}
      <section className="border-b border-slate-200/80 bg-gradient-to-br from-white via-[#F8FAFC] to-[#EFF6FF] py-12 text-ink">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-burgundy/20 bg-burgundy/5 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-burgundy">
            <Sparkles className="h-3.5 w-3.5" /> Official Programme &amp; Schedule
          </span>
          <h1 className="mt-4 font-serif text-3xl font-bold text-ink sm:text-5xl">
            {pageTitle || "Event Agenda & Schedule"}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            {pageSubtitle || "Complete day-wise sessions, distinguished Vaidya speakers, workshops, and timings."}
          </p>

          {/* Summary pills */}
          <div className="mt-6 flex flex-wrap gap-3 text-xs font-bold text-[#0F294D]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-white px-3.5 py-1.5 shadow-2xs">
              <Calendar className="h-3.5 w-3.5 text-blue-700" /> {dayKeys.length} Programme Days
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-white px-3.5 py-1.5 shadow-2xs">
              <Clock className="h-3.5 w-3.5 text-blue-700" /> {sessions.length} Scheduled Sessions
            </span>
            {sessions[0]?.location && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-white px-3.5 py-1.5 shadow-2xs">
                <MapPin className="h-3.5 w-3.5 text-blue-700" /> {sessions[0].location}
              </span>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        {/* Filter & Controls Bar */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Day filter buttons */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedDay("ALL")}
                className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                  selectedDay === "ALL"
                    ? "bg-burgundy text-white shadow-xs"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:border-burgundy/40"
                }`}
              >
                All Days ({sessions.length})
              </button>
              {dayKeys.map((d) => (
                <button
                  key={d.label}
                  type="button"
                  onClick={() => setSelectedDay(d.label)}
                  className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                    selectedDay === d.label
                      ? "bg-burgundy text-white shadow-xs"
                      : "border border-slate-200 bg-slate-50 text-slate-700 hover:border-burgundy/40"
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            {/* View mode toggle */}
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => setViewMode("timeline")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  viewMode === "timeline" ? "bg-burgundy text-white" : "text-slate-600 hover:text-ink"
                }`}
              >
                <List className="h-3.5 w-3.5" /> Timeline
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  viewMode === "table" ? "bg-burgundy text-white" : "text-slate-600 hover:text-ink"
                }`}
              >
                <TableIcon className="h-3.5 w-3.5" /> Timetable
              </button>
            </div>
          </div>

          {/* Search + Session Detail Picker */}
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search speaker, workshop, or venue..."
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2.5 pl-10 pr-4 text-sm text-ink outline-none transition focus:border-burgundy focus:bg-white"
              />
            </div>

            <select
              value={selectedSessionId}
              onChange={(e) => setSelectedSessionId(e.target.value)}
              aria-label="Select a session detail"
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-burgundy focus:bg-white"
            >
              <option value="">Quick jump: Select a session for details…</option>
              {sessions.map((s) => (
                <option key={s.id} value={String(s.id)}>
                  {formatTimeRange(s.start_time, s.end_time)} — {s.speaker_name || s.title}
                </option>
              ))}
            </select>
          </div>

          {pickedSession && (
            <div className="mt-4 rounded-xl border border-blue-200 bg-[#EFF6FF] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-800">
                  {pickedSession.title} · {formatTimeRange(pickedSession.start_time, pickedSession.end_time)}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedSessionId("")}
                  className="text-xs font-bold text-slate-500 hover:text-ink"
                >
                  Dismiss
                </button>
              </div>
              <p className="mt-1 font-serif text-lg font-bold text-ink">{pickedSession.speaker_name}</p>
              {pickedSession.description && (
                <p className="mt-1 text-sm text-slate-700">{pickedSession.description}</p>
              )}
              {pickedSession.location && (
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                  <MapPin className="h-3.5 w-3.5 text-burgundy" /> {pickedSession.location}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Empty state */}
        {!filtered.length ? (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <Calendar className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 font-serif text-lg font-bold text-ink">No matching sessions found</p>
            <p className="mt-1 text-sm text-slate-500">Try clearing your search or selecting All Days.</p>
          </div>
        ) : viewMode === "timeline" ? (
          <div className="mt-8 space-y-10">
            {groupedByDay.map((group) => (
              <div key={group.dayLabel} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-burgundy">
                      <Calendar className="h-3.5 w-3.5" /> {group.dateStr}
                    </span>
                    <h2 className="mt-2 font-serif text-2xl font-bold text-ink">{group.dayLabel}</h2>
                  </div>
                  {group.location && (
                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-xs font-semibold text-slate-700">
                      <MapPin className="h-4 w-4 text-burgundy" /> {group.location}
                    </span>
                  )}
                </div>

                <div className="relative mt-6 space-y-4 before:absolute before:bottom-3 before:left-[15px] before:top-3 before:w-0.5 before:bg-blue-100 sm:before:left-[175px]">
                  {group.items.map((item) => {
                    const isBreak = isBreakSession(item.speaker_name);
                    return (
                      <div key={item.id} className="relative flex flex-col gap-2 pl-10 sm:flex-row sm:items-start sm:gap-8 sm:pl-0">
                        {/* Time column */}
                        <div className="shrink-0 sm:w-40 sm:text-right sm:pr-4">
                          <span className="inline-flex items-center gap-1 rounded-lg bg-[#EFF6FF] px-2.5 py-1 text-xs font-bold text-[#0F294D]">
                            <Clock className="h-3 w-3 text-blue-700" />
                            {formatTimeRange(item.start_time, item.end_time)}
                          </span>
                        </div>

                        {/* Timeline dot */}
                        <span
                          className={`absolute left-2 top-2 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white shadow-xs sm:left-[168px] ${
                            isBreak ? "bg-slate-400" : "bg-burgundy"
                          }`}
                        />

                        {/* Session card */}
                        <div
                          className={`flex-1 rounded-2xl border p-4 transition ${
                            isBreak
                              ? "border-slate-200/80 bg-[#F8FAFC]"
                              : "border-blue-100 bg-white hover:border-burgundy/40 hover:shadow-xs"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-2.5">
                              <span
                                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                                  isBreak ? "bg-slate-200/70 text-slate-600" : "bg-[#EFF6FF] text-burgundy"
                                }`}
                              >
                                {isBreak ? <Coffee className="h-4 w-4" /> : <Mic2 className="h-4 w-4" />}
                              </span>
                              <div>
                                <h3 className="font-serif text-base font-bold text-ink sm:text-lg">
                                  {item.speaker_name || item.title}
                                </h3>
                                {item.speaker_bio && (
                                  <p className="mt-0.5 text-xs font-medium text-blue-800">{item.speaker_bio}</p>
                                )}
                                {item.description && (
                                  <p className="mt-1.5 text-sm text-slate-600">{item.description}</p>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Timetable Table View */
          <div className="mt-8 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-[#0F294D] text-xs uppercase tracking-wider text-white">
                  <tr>
                    <th className="px-5 py-3.5 font-bold">Date / Day</th>
                    <th className="px-5 py-3.5 font-bold">Time (IST)</th>
                    <th className="px-5 py-3.5 font-bold">Session / Speaker</th>
                    <th className="px-5 py-3.5 font-bold">Venue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((s) => (
                    <tr key={s.id} className="hover:bg-[#EFF6FF]/50">
                      <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-slate-700">
                        {formatDateLabel(s.start_time)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 font-bold text-burgundy">
                        {formatTimeRange(s.start_time, s.end_time)}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-ink">{s.speaker_name || s.title}</p>
                        {s.description && <p className="mt-0.5 text-xs text-slate-500">{s.description}</p>}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">{s.location || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
