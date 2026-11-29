"use client";

import { useEffect, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight, ExternalLink, Images, PlayCircle, X } from "lucide-react";
import type { GalleryImage, GalleryYearGroup } from "@/lib/seminar-api";

export default function GalleryClient({ groups }: { groups: GalleryYearGroup[] }) {
  const [selectedYear, setSelectedYear] = useState<string>("ALL");
  const [lightbox, setLightbox] = useState<{ images: GalleryImage[]; index: number; title: string } | null>(null);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
      if (e.key === "ArrowRight") {
        setLightbox((prev) =>
          prev ? { ...prev, index: (prev.index + 1) % prev.images.length } : null
        );
      }
      if (e.key === "ArrowLeft") {
        setLightbox((prev) =>
          prev ? { ...prev, index: (prev.index - 1 + prev.images.length) % prev.images.length } : null
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox]);

  const visibleGroups =
    selectedYear === "ALL" ? groups : groups.filter((g) => g.year === selectedYear);

  return (
    <div className="space-y-10">
      {/* Year/Event Filter Pills */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <button
          type="button"
          onClick={() => setSelectedYear("ALL")}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
            selectedYear === "ALL"
              ? "bg-burgundy text-white shadow-xs"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          <Images className="h-3.5 w-3.5" /> All Events & Years
        </button>
        {groups.map((g) => (
          <button
            key={g.year + g.title}
            type="button"
            onClick={() => setSelectedYear(g.year)}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
              selectedYear === g.year
                ? "bg-burgundy text-white shadow-xs"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <Calendar className="h-3.5 w-3.5" /> {g.year} — {g.title} ({g.images.length})
          </button>
        ))}
      </div>

      {visibleGroups.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Images className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 font-serif text-lg font-bold text-ink">Gallery photos will appear here soon</p>
        </div>
      ) : (
        visibleGroups.map((group) => (
          <section key={group.year + group.title} className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <span className="inline-block rounded-full bg-gold/15 px-3 py-0.5 text-xs font-bold text-[#1D4ED8]">
                  Year {group.year}
                </span>
                <h2 className="mt-1.5 font-serif text-2xl font-bold text-ink sm:text-3xl">{group.title}</h2>
              </div>
              {group.youtubePlaylistUrl && (
                <a
                  href={group.youtubePlaylistUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-red-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-red-700"
                >
                  <PlayCircle className="h-4 w-4" />
                  {group.youtubePlaylistLabel || "Watch YouTube Playlist"}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {group.images.map((img, idx) => (
                <button
                  key={`${group.year}-${idx}`}
                  type="button"
                  onClick={() => setLightbox({ images: group.images, index: idx, title: group.title })}
                  className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100">
                    <img
                      src={img.src}
                      alt={img.caption || `${group.title} photo ${idx + 1}`}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  </div>
                  {img.caption && (
                    <div className="p-3 text-xs font-medium text-slate-700">{img.caption}</div>
                  )}
                </button>
              ))}
            </div>
          </section>
        ))
      )}

      {/* Lightbox Modal */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
          onClick={() => setLightbox(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-5xl w-full flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightbox(null)}
              className="absolute -top-12 right-0 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="relative flex w-full items-center justify-center">
              {lightbox.images.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setLightbox({
                      ...lightbox,
                      index: (lightbox.index - 1 + lightbox.images.length) % lightbox.images.length,
                    })
                  }
                  className="absolute left-2 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/80"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
              )}
              <img
                src={lightbox.images[lightbox.index].src}
                alt={lightbox.images[lightbox.index].caption || lightbox.title}
                className="max-h-[78vh] w-auto rounded-2xl object-contain shadow-2xl"
              />
              {lightbox.images.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setLightbox({
                      ...lightbox,
                      index: (lightbox.index + 1) % lightbox.images.length,
                    })
                  }
                  className="absolute right-2 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/80"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              )}
            </div>
            <p className="mt-3 text-center text-sm font-medium text-white/90">
              {lightbox.title} · Photo {lightbox.index + 1} of {lightbox.images.length}
              {lightbox.images[lightbox.index].caption ? ` — ${lightbox.images[lightbox.index].caption}` : ""}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
