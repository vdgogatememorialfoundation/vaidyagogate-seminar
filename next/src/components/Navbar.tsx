"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  CalendarClock,
  ChevronDown,
  ExternalLink,
  FileText,
  LayoutDashboard,
  LogIn,
  Menu,
  UserPlus,
  X,
} from "lucide-react";
import { readDoctorUser, type DoctorUser } from "@/lib/seminar-api";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/#about", label: "About Foundation" },
  { href: "/agenda", label: "Agenda" },
  { href: "/speakers", label: "Speakers" },
  { href: "/gallery", label: "Gallery" },
  { href: "/delegates", label: "Delegates" },
  { href: "/verify", label: "Certificates" },
  { href: "/track-application", label: "Track" },
  { href: "/#contact", label: "Contact" },
];

type LegalMenuItem = { id: string; title: string };
const DEFAULT_LEGAL_ITEMS: LegalMenuItem[] = [
  { id: "terms", title: "Terms & Conditions" },
  { id: "privacy", title: "Privacy Policy" },
  { id: "refund", title: "Refund Policy" },
  { id: "cancellation", title: "Cancellation Policy" },
];

type Maint = { upcoming?: boolean; starts_label?: string; go_live_label?: string };

export default function Navbar() {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);
  const [mobileLegalOpen, setMobileLegalOpen] = useState(false);
  const [legalItems, setLegalItems] = useState<LegalMenuItem[]>(DEFAULT_LEGAL_ITEMS);
  const [user, setUser] = useState<DoctorUser | null>(null);
  const [maint, setMaint] = useState<Maint | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setUser(readDoctorUser());
    setOpen(false);
    setLegalOpen(false);
  }, [pathname]);

  useEffect(() => {
    fetch("/api/public/maintenance-status")
      .then((r) => (r.ok ? r.json() : null))
      .then((m) => m && setMaint(m))
      .catch(() => {});

    fetch("/api/public/site-cms")
      .then((r) => (r.ok ? r.json() : null))
      .then((cms) => {
        if (Array.isArray(cms?.legalPages) && cms.legalPages.length > 0) {
          const sorted = [...cms.legalPages]
            .filter((p: any) => p && (p.id || p.title))
            .sort((a: any, b: any) => (Number(a.order) || 99) - (Number(b.order) || 99))
            .map((p: any) => ({
              id: String(p.id || p.title).toLowerCase().replace(/[^a-z0-9-]+/g, "-"),
              title: String(p.title || p.id),
            }));
          if (sorted.length > 0) setLegalItems(sorted);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setLegalOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
  const legalActive = pathname === "/legal" || pathname.startsWith("/legal/");

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      {maint?.upcoming && maint.starts_label ? (
        <div className="bg-amber-600 text-white">
          <p className="mx-auto flex max-w-7xl items-center justify-center gap-2 px-4 py-1.5 text-center text-xs font-medium">
            <CalendarClock className="h-3.5 w-3.5 shrink-0" />
            Scheduled maintenance from {maint.starts_label}
            {maint.go_live_label ? ` to ${maint.go_live_label}` : ""}.
          </p>
        </div>
      ) : null}

      <div className="border-b border-[#0F294D] bg-[#0F294D] text-[11px] text-white/90">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 sm:px-6">
          <p className="font-medium tracking-wide">
            Vaidya Gogate Memorial Foundation · National Seminar Portal
          </p>
          <div className="hidden items-center gap-4 sm:flex">
            <a href="https://vaidyagogate.org" className="inline-flex items-center gap-1 transition hover:text-blue-200">
              Main Foundation <ExternalLink className="h-3 w-3" />
            </a>
            <a href="https://autism.vaidyagogate.org" className="transition hover:text-blue-200">
              Autism Portal
            </a>
            <a href="https://fellowship.vaidyagogate.org" className="transition hover:text-blue-200">
              Fellowship
            </a>
          </div>
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <img
            src="/api/branding/logo/file"
            alt="Vaidya Gogate Memorial Foundation"
            className="h-10 w-10 rounded-xl border border-slate-200 bg-white object-contain p-0.5 shadow-xs"
          />
          <div>
            <p className="font-serif text-sm font-bold leading-tight text-ink sm:text-base">
              Vaidya Gogate Memorial Foundation
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-gold">
              National Seminar Portal
            </p>
          </div>
        </Link>

        {/* Desktop Nav + Legal Dropdown */}
        <nav className="hidden items-center gap-0.5 xl:flex">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`whitespace-nowrap rounded-lg px-2.5 py-2 text-[13px] font-semibold transition ${
                isActive(item.href)
                  ? "bg-burgundy/10 text-burgundy"
                  : "text-slate-700 hover:bg-slate-100 hover:text-ink"
              }`}
            >
              {item.label}
            </Link>
          ))}

          {/* Legal Pages Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setLegalOpen((v) => !v)}
              aria-expanded={legalOpen}
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-2 text-[13px] font-semibold transition ${
                legalActive || legalOpen
                  ? "bg-burgundy/10 text-burgundy"
                  : "text-slate-700 hover:bg-slate-100 hover:text-ink"
              }`}
            >
              <span>Legal</span>
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${legalOpen ? "rotate-180" : ""}`} />
            </button>

            {legalOpen && (
              <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
                <Link
                  href="/legal"
                  onClick={() => setLegalOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-[#0F294D] hover:bg-[#EFF6FF]"
                >
                  <FileText className="h-3.5 w-3.5 text-burgundy" />
                  All Legal &amp; Policies
                </Link>
                <div className="my-1 border-t border-slate-100" />
                {legalItems.map((lp) => (
                  <Link
                    key={lp.id}
                    href={`/legal/${lp.id}`}
                    onClick={() => setLegalOpen(false)}
                    className={`block rounded-xl px-3 py-2 text-xs font-semibold transition ${
                      pathname === `/legal/${lp.id}`
                        ? "bg-burgundy text-white"
                        : "text-slate-700 hover:bg-[#EFF6FF] hover:text-burgundy"
                    }`}
                  >
                    {lp.title}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </nav>

        <div className="hidden shrink-0 items-center gap-2 sm:flex">
          {user ? (
            <Link
              href="/doctor"
              className="inline-flex items-center gap-2 rounded-full bg-burgundy px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-burgundy-dark"
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              <span>Dr. {user.first_name || "Dashboard"}</span>
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-ink transition hover:border-burgundy hover:text-blue-700"
              >
                <LogIn className="h-3.5 w-3.5" /> Sign In
              </Link>
              <Link
                href="/login?mode=signup"
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-burgundy px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-burgundy-dark"
              >
                <UserPlus className="h-3.5 w-3.5" /> Sign Up
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-label="Toggle menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-ink xl:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Left Slide-Over Side Drawer */}
      {open && (
        <div className="fixed inset-0 z-50 flex xl:hidden">
          <div
            className="fixed inset-0 bg-[#091B36]/60 backdrop-blur-xs"
            onClick={() => setOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 bg-[#0F294D] px-4 py-4 text-white">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src="/api/branding/logo/file"
                  alt="VGMF"
                  className="h-9 w-9 shrink-0 rounded-xl bg-white object-contain p-0.5"
                />
                <div className="min-w-0">
                  <p className="truncate font-serif text-sm font-bold text-white">VGMF Seminar</p>
                  <p className="truncate text-[10px] font-semibold uppercase tracking-widest text-blue-200">National Portal</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="rounded-lg bg-white/15 p-1.5 text-white hover:bg-white/25"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`block rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    isActive(item.href) ? "bg-[#EFF6FF] text-[#0F294D] font-bold" : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {item.label}
                </Link>
              ))}

              {/* Legal Submenu inside Left Side Drawer */}
              <div className="mt-2 rounded-xl border border-slate-100 bg-[#F8FAFC] p-2">
                <button
                  type="button"
                  onClick={() => setMobileLegalOpen((v) => !v)}
                  className="flex w-full items-center justify-between px-2 py-1.5 text-sm font-bold text-[#0F294D]"
                >
                  <span>Legal Pages ({legalItems.length})</span>
                  <ChevronDown className={`h-4 w-4 transition-transform ${mobileLegalOpen ? "rotate-180" : ""}`} />
                </button>
                {mobileLegalOpen && (
                  <div className="mt-1 space-y-1 pl-2">
                    <Link href="/legal" onClick={() => setOpen(false)} className="block rounded-lg px-2.5 py-1.5 text-xs font-bold text-burgundy">
                      All Legal &amp; Policies
                    </Link>
                    {legalItems.map((lp) => (
                      <Link
                        key={lp.id}
                        href={`/legal/${lp.id}`}
                        onClick={() => setOpen(false)}
                        className="block rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-white"
                      >
                        {lp.title}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="border-t border-slate-200 p-4 space-y-2">
              {user ? (
                <Link
                  href="/doctor"
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-center gap-2 rounded-xl bg-burgundy px-4 py-2.5 text-sm font-bold text-white"
                >
                  <LayoutDashboard className="h-4 w-4" /> Open Doctor Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-ink"
                  >
                    <LogIn className="h-4 w-4" /> Sign In
                  </Link>
                  <Link
                    href="/login?mode=signup"
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-center gap-2 rounded-xl bg-burgundy px-4 py-2.5 text-sm font-bold text-white"
                  >
                    <UserPlus className="h-4 w-4" /> Sign Up
                  </Link>
                </>
              )}
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}
