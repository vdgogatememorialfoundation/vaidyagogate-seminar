"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, ArrowRight } from "lucide-react";

export interface MarketingBannerSlide {
  id?: number | string;
  title?: string;
  subtitle?: string;
  description?: string;
  imagePath?: string;
  image?: string;
  ctaText?: string;
  ctaUrl?: string;
  sortOrder?: number;
  enabled?: number | boolean;
}

interface Props {
  banners: MarketingBannerSlide[];
  autoSlideMs?: number;
}

function resolveImg(src?: string) {
  if (!src) return "";
  const s = src.trim();
  if (s.startsWith("http://") || s.startsWith("https://") || s.startsWith("/")) return s;
  return "/" + s;
}

export default function HeroBannerSlider({ banners, autoSlideMs = 5500 }: Props) {
  const slides = (banners || []).filter((b) => {
    const enabled = b.enabled === undefined ? true : Number(b.enabled) !== 0 && b.enabled !== false;
    return enabled && Boolean(b.imagePath || b.image);
  });

  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (slides.length < 2 || paused) return;
    const ms = Math.max(3000, Number(autoSlideMs) || 5500);
    const t = setInterval(() => {
      setIdx((i) => (i + 1) % slides.length);
    }, ms);
    return () => clearInterval(t);
  }, [slides.length, paused, autoSlideMs]);

  if (!slides.length) return null;

  const current = slides[idx] || slides[0];
  const hasOverlayCopy = Boolean(current.title || current.subtitle || current.description || current.ctaText);

  const prev = () => setIdx((i) => (i - 1 + slides.length) % slides.length);
  const next = () => setIdx((i) => (i + 1) % slides.length);

  return (
    <section
      aria-label="Featured Seminar Banners"
      className="border-b border-slate-200/80 bg-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-6">
        <div className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md sm:rounded-3xl">
          {/* Slides viewport */}
          <div className="relative aspect-[16/8] w-full sm:aspect-[21/9] lg:aspect-[24/9]">
            {slides.map((slide, i) => {
              const imgUrl = resolveImg(slide.imagePath || slide.image);
              const isActive = i === idx;
              return (
                <div
                  key={slide.id ?? i}
                  aria-hidden={!isActive}
                  className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                    isActive ? "z-10 opacity-100" : "pointer-events-none z-0 opacity-0"
                  }`}
                >
                  {/* Crisp full banner image without cropping text */}
                  <img
                    src={imgUrl}
                    alt={slide.title || `VGMF National Seminar Banner ${i + 1}`}
                    className="absolute inset-0 m-auto h-full w-full object-contain"
                  />
                </div>
              );
            })}

            {/* Optional text/CTA overlay only if configured in CMS */}
            {hasOverlayCopy && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#091B36]/95 via-[#091B36]/70 to-transparent px-6 pb-12 pt-14 text-white sm:px-10">
                {current.subtitle && (
                  <p className="text-xs font-bold uppercase tracking-widest text-blue-200">{current.subtitle}</p>
                )}
                {current.title && (
                  <h2 className="mt-1 font-serif text-xl font-bold sm:text-3xl">{current.title}</h2>
                )}
                {current.description && (
                  <p className="mt-1.5 max-w-2xl text-xs text-blue-100 sm:text-sm">{current.description}</p>
                )}
                {current.ctaText && current.ctaUrl && (
                  <a
                    href={current.ctaUrl}
                    className="pointer-events-auto mt-3 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2 text-xs font-bold text-[#0F294D] shadow-md transition hover:bg-blue-50"
                  >
                    {current.ctaText} <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            )}

            {/* Prev / Next arrows */}
            {slides.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={prev}
                  aria-label="Previous banner"
                  className="absolute left-3 top-1/2 z-30 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-[#091B36]/75 text-white backdrop-blur-md transition hover:bg-white hover:text-[#0F294D] sm:left-4 sm:h-11 sm:w-11"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={next}
                  aria-label="Next banner"
                  className="absolute right-3 top-1/2 z-30 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-[#091B36]/75 text-white backdrop-blur-md transition hover:bg-white hover:text-[#0F294D] sm:right-4 sm:h-11 sm:w-11"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}

            {/* Bottom bar: slide counter, dots, pause toggle */}
            {slides.length > 1 && (
              <div className="absolute inset-x-0 bottom-3 z-30 flex items-center justify-between px-4 sm:px-6">
                <span className="rounded-full border border-white/20 bg-[#091B36]/75 px-3 py-1 text-[11px] font-bold text-white/90 backdrop-blur-md">
                  {idx + 1} / {slides.length}
                </span>

                <div className="flex items-center gap-1.5 rounded-full border border-white/20 bg-[#091B36]/75 px-3 py-1.5 backdrop-blur-md">
                  {slides.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setIdx(i)}
                      aria-label={`Go to slide ${i + 1}`}
                      className={`h-2 rounded-full transition-all ${
                        i === idx ? "w-7 bg-white" : "w-2 bg-white/45 hover:bg-white/75"
                      }`}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  aria-label={paused ? "Resume slideshow" : "Pause slideshow"}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-[#091B36]/75 text-white/90 backdrop-blur-md transition hover:bg-white hover:text-[#0F294D]"
                >
                  {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
