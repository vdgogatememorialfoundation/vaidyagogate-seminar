"use client";

import { useMemo, useState } from "react";
import { Search, Users, Building2, Sparkles, Calendar } from "lucide-react";
import { resolveMediaUrl, type Speaker } from "@/lib/seminar-api";

interface EventGroup {
  event: string;
  speakers: Speaker[];
}

export default function SpeakersClient({ groups }: { groups: EventGroup[] }) {
  const [selectedEvent, setSelectedEvent] = useState<string>("ALL");
  const [query, setQuery] = useState("");

  const totalCount = useMemo(
    () => groups.reduce((acc, g) => acc + g.speakers.length, 0),
    [groups]
  );

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return groups
      .filter((g) => selectedEvent === "ALL" || g.event === selectedEvent)
      .map((g) => ({
        ...g,
        speakers: g.speakers.filter((sp) => {
          if (!q) return true;
          return (
            (sp.name || "").toLowerCase().includes(q) ||
            (sp.role || "").toLowerCase().includes(q) ||
            (sp.org || "").toLowerCase().includes(q) ||
            (sp.seminar || "").toLowerCase().includes(q)
          );
        }),
      }))
      .filter((g) => g.speakers.length > 0);
  }, [groups, selectedEvent, query]);

  return (
    <div className="space-y-8">
      {/* Filter & Search Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedEvent("ALL")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
                selectedEvent === "ALL"
                  ? "bg-burgundy text-white shadow-xs"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              All Events ({totalCount})
            </button>
            {groups.map((g) => (
              <button
                key={g.event}
                type="button"
                onClick={() => setSelectedEvent(g.event)}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
                  selectedEvent === g.event
                    ? "bg-burgundy text-white shadow-xs"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                <Calendar className="h-3.5 w-3.5" />
                {g.event} ({g.speakers.length})
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search speaker, topic, college..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-ink outline-none transition focus:border-burgundy focus:bg-white"
            />
          </div>
        </div>
      </div>

      {/* Event-by-Event Sections */}
      {filteredGroups.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Users className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 font-serif text-lg font-bold text-ink">No speakers matched your filter</p>
          <p className="mt-1 text-sm text-slate-500">Try clearing the search box or switching to All Events.</p>
        </div>
      ) : (
        filteredGroups.map((group) => (
          <section key={group.event} className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-burgundy/10 text-burgundy">
                  <Calendar className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-gold">Event Speaker Faculty</p>
                  <h2 className="font-serif text-2xl font-bold text-ink">{group.event}</h2>
                </div>
              </div>
              <span className="rounded-full border border-burgundy/20 bg-burgundy/5 px-3.5 py-1 text-xs font-bold text-burgundy">
                {group.speakers.length} {group.speakers.length === 1 ? "Speaker" : "Speakers"}
              </span>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {group.speakers.map((sp, idx) => {
                const imgSrc = resolveMediaUrl(sp.image);
                const initials = (sp.name || "DR")
                  .replace(/^Dr.?s*/i, "")
                  .split(/s+/)
                  .slice(0, 2)
                  .map((w) => w[0]?.toUpperCase() || "")
                  .join("");
                return (
                  <article
                    key={`${group.event}-${sp.name}-${idx}`}
                    className="group overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition hover:-translate-y-0.5 hover:border-burgundy/30 hover:shadow-md"
                  >
                    <div className="relative aspect-[4/4] w-full overflow-hidden bg-gradient-to-br from-[#EFF6FF] to-[#DBEAFE]">
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={sp.name}
                          className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center font-serif text-4xl font-bold text-burgundy/60">
                          {initials}
                        </div>
                      )}
                      <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-burgundy shadow-xs">
                        {group.event}
                      </span>
                    </div>
                    <div className="p-4">
                      <h3 className="font-serif text-lg font-bold leading-snug text-ink">{sp.name}</h3>
                      {sp.role && (
                        <p className="mt-1.5 text-xs font-medium leading-relaxed text-slate-600">{sp.role}</p>
                      )}
                      {sp.org && (
                        <p className="mt-2.5 flex items-start gap-1.5 border-t border-slate-100 pt-2.5 text-xs font-semibold text-burgundy">
                          <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>{sp.org}</span>
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
