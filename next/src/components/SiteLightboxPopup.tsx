"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, Image as ImageIcon, X } from "lucide-react";
import { resolveMediaUrl } from "@/lib/seminar-api";

export interface LightboxSlide {
  imagePath?: string;
  heading?: string;
  body?: string;
  ctaText?: string;
  ctaUrl?: string;
  cta2Text?: string;
  cta2Url?: string;
}

export interface SiteLightboxConfig {
  enabled?: boolean;
  showMode?: string;
  delaySeconds?: number;
  autoSlideMs?: number;
  imagePath?: string;
  slides?: LightboxSlide[];
  images?: LightboxSlide[];
}

function extractSlides(cfg?: SiteLightboxConfig | null): LightboxSlide[] {
  if (!cfg) return [];
  const raw: LightboxSlide[] = [];
  if (Array.isArray(cfg.slides)) raw.push(...cfg.slides);
  if (Array.isArray(cfg.images)) raw.push(...cfg.images);
  if (cfg.imagePath && raw.length === 0) {
    raw.push({
      imagePath: cfg.imagePath,
      heading: (cfg as any).heading || "",
      body: (cfg as any).body || "",
      ctaText: (cfg as any).ctaText || "",
      ctaUrl: (cfg as any).ctaUrl || "",
      cta2Text: (cfg as any).cta2Text || "",
      cta2Url: (cfg as any).cta2Url || "",
    });
  }
  const seen = new Set<string>();
  return raw.filter((s) => {
    if (!s || (!s.imagePath && !s.heading && !s.body)) return false;
    const key = `${s.imagePath || ""}|${s.heading || ""}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const DISMISS_KEY = "vgmf_flyer_popup_dismissed_v2";

export default function SiteLightboxPopup({ lightbox }: { lightbox?: SiteLightboxConfig | null }) {
  const [config, setConfig] = useState<SiteLightboxConfig | null>(lightbox || null);
  const [open, setOpen] = useState(false);
  const [idx, setIdx] = useState(0);

  // Also fetch live /api/public/marketing popup config client-side so Admin updates show immediately
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/public/marketing", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (active && data?.popup && extractSlides(data.popup).length > 0) {
          setConfig(data.popup);
        }
      } catch {
        // Keep SSR lightbox config
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const slides = extractSlides(config);

  const handleClose = () => {
    setOpen(false);
    try {
      window.sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {}
  };

  useEffect(() => {
    const onManualOpen = () => {
      if (slides.length > 0) {
        setIdx(0);
        setOpen(true);
      }
    };
    window.addEventListener("vgmf-open-flyer", onManualOpen);
    return () => window.removeEventListener("vgmf-open-flyer", onManualOpen);
  }, [slides.length]);

  useEffect(() => {
    if (!config?.enabled || slides.length === 0) return;
    const mode = config.showMode || "once_session";
    if (mode === "once_session") {
      try {
        if (window.sessionStorage.getItem(DISMISS_KEY) === "1") return;
      } catch {}
    }
    const delay = Math.max(250, Number(config.delaySeconds || 0) * 1000);
    const timer = setTimeout(() => {
      setOpen(true);
    }, delay);
    return () => clearTimeout(timer);
  }, [config?.enabled, config?.showMode, config?.delaySeconds, slides.length]);

  useEffect(() => {
    if (!open || slides.length <= 1) return;
    const ms = Math.max(2500, Number(config?.autoSlideMs || 5500));
    const iv = setInterval(() => setIdx((i) => (i + 1) % slides.length), ms);
    return () => clearInterval(iv);
  }, [open, slides.length, config?.autoSlideMs]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (slides.length === 0) return null;

  const current = slides[idx] || slides[0];
  const imgUrl = resolveMediaUrl(current.imagePath);

  return (
    <>
      {/* Quick reopen pill when popup is dismissed */}
      {!open && config?.enabled && (
        <button
          type="button"
          onClick={() => {
            setIdx(0);
            setOpen(true);
          }}
          className="fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/95 px-4 py-2.5 text-xs font-bold text-[#0F294D] shadow-lg backdrop-blur-md transition hover:bg-[#0F294D] hover:text-white"
        >
          <ImageIcon className="h-4 w-4" />
          Official Flyer
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Official Seminar Flyer"
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#091B36]/80 p-4 backdrop-blur-xs"
          onClick={handleClose}
        >
          <div
            className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-blue-100 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close flyer popup"
              className="absolute right-3 top-3 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-[#0F294D] shadow-md transition hover:bg-[#0F294D] hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            {imgUrl && (
              <div className="relative bg-[#F8FAFC]">
                <img
                  src={imgUrl}
                  alt={current.heading || "VGMF Official Seminar Flyer"}
                  className="max-h-[76vh] w-full object-contain"
                />
                {slides.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setIdx((i) => (i - 1 + slides.length) % slides.length)}
                      aria-label="Previous flyer"
                      className="absolute left-2 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#0F294D] shadow"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setIdx((i) => (i + 1) % slides.length)}
                      aria-label="Next flyer"
                      className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#0F294D] shadow"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                )}
              </div>
            )}

            {(current.heading || current.body || current.ctaText || current.cta2Text) && (
              <div className="space-y-2 p-5 text-center">
                {current.heading && <h3 className="font-serif text-xl font-bold text-ink">{current.heading}</h3>}
                {current.body && <p className="text-sm text-slate-600">{current.body}</p>}
                <div className="flex flex-wrap justify-center gap-2.5 pt-2">
                  {current.ctaText && current.ctaUrl && (
                    <a
                      href={current.ctaUrl}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#0F294D] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#091B36]"
                    >
                      {current.ctaText} <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {current.cta2Text && current.cta2Url && (
                    <a
                      href={current.cta2Url}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-5 py-2.5 text-xs font-bold text-ink hover:border-[#0F294D]"
                    >
                      {current.cta2Text}
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
