"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CalendarClock, LayoutDashboard, Menu, UserRound, X } from "lucide-react";
import { readDoctorUser, type DoctorUser } from "@/lib/seminar-api";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/seminars", label: "Seminars" },
  { href: "/agenda", label: "Agenda" },
  { href: "/speakers", label: "Speakers" },
  { href: "/gallery", label: "Gallery" },
  { href: "/delegates", label: "Delegates" },
  { href: "/verify", label: "Certificates" },
  { href: "/support", label: "Support" },
  { href: "/#contact", label: "Contact" },
];

type Maint = { upcoming?: boolean; starts_label?: string; go_live_label?: string };

export default function Navbar() {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<DoctorUser | null>(null);
  const [ticker, setTicker] = useState<string[]>([]);
  const [maint, setMaint] = useState<Maint | null>(null);

  useEffect(() => {
    setUser(readDoctorUser());
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    fetch("/api/public/site-cms")
      .then((r) => (r.ok ? r.json() : null))
      .then((cms) => {
        const list = [
          ...(Array.isArray(cms?.scrollingAnnouncements) ? cms.scrollingAnnouncements : []),
          ...(cms?.tickerText ? [cms.tickerText] : []),
        ]
          .map((t: unknown) => String(t || "").trim())
          .filter(Boolean);
        setTicker(list);
      })
      .catch(() => {});
    fetch("/api/public/maintenance-status")
      .then((r) => (r.ok ? r.json() : null))
      .then((m) => m && setMaint(m))
      .catch(() => {});
  }, []);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <div className="sticky top-0 z-40">
      {maint?.upcoming && maint.starts_label ? (
        <div className="bg-burgundy text-white">
          <p className="mx-auto flex max-w-7xl items-center justify-center gap-2 px-4 py-1.5 text-center text-xs font-medium">
            <CalendarClock className="h-3.5 w-3.5 shrink-0" />
            Scheduled maintenance from {maint.starts_label}
            {maint.go_live_label ? ` to ${maint.go_live_label}` : ""}. The portal will be unavailable during this time.
          </p>
        </div>
      ) : null}
      <header className="border-b border-gold/40 bg-white shadow-[0_8px_24px_rgba(11,31,58,0.06)]">
        <div className="mx-auto flex h-[78px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-2 sm:gap-3" aria-label="Vaidya Gogate Memorial Foundation — Seminar home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/api/branding/logo/file" alt="" className="h-12 w-auto max-w-[150px] shrink-0 object-contain" />
            <span className="hidden h-10 w-px bg-gold/50 sm:block" aria-hidden />
            <span className="min-w-0">
              <span className="block truncate font-serif text-[14px] font-semibold leading-tight text-ink sm:text-base">Vaidya Gogate</span>
              <span className="block truncate text-[10px] font-medium uppercase tracking-[0.16em] text-gold sm:text-[11px]">National Seminar</span>
            </span>
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-5 lg:flex xl:gap-6">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap text-[12px] font-medium tracking-wide transition xl:text-[13px] ${
                  isActive(item.href) ? "text-burgundy" : "text-ink hover:text-burgundy"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {user ? (
              <a
                href="/doctor"
                className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white transition hover:bg-burgundy"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Dr. {user.first_name || "Dashboard"}</span>
              </a>
            ) : (
              <>
                <Link
                  href="/login?mode=signup"
                  className="hidden rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white transition hover:bg-burgundy sm:inline-flex"
                >
                  Register
                </Link>
                <Link
                  href="/login"
                  aria-label="Sign in"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-paper hover:text-burgundy"
                >
                  <UserRound className="h-5 w-5" />
                </Link>
              </>
            )}
            <button
              type="button"
              onClick={() => setOpen(!open)}
              aria-label="Toggle menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border text-ink lg:hidden"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {open && (
          <div className="border-t border-border bg-white px-4 pb-5 pt-3 lg:hidden">
            <div className="grid grid-cols-2 gap-1 sm:grid-cols-3">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-xl px-3 py-2.5 text-sm font-medium ${
                    isActive(item.href) ? "bg-paper text-burgundy" : "text-ink hover:bg-paper"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </div>
            {!user && (
              <Link href="/login?mode=signup" className="mt-3 flex items-center justify-center rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-white">
                Register
              </Link>
            )}
          </div>
        )}
      </header>
      {ticker.length > 0 && (
        <div className="overflow-hidden bg-ink py-2 text-[13px] font-medium text-white">
          <div className="vgmf-marquee-track">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1}>
                {ticker.map((t, i) => (
                  <span key={`${copy}-${i}`} className="flex items-center gap-2 px-6">
                    <span className="rounded bg-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink">Seminar</span>
                    {t}
                    <span className="text-gold">•</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
