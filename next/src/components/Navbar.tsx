"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, LayoutDashboard, ExternalLink, UserPlus, LogIn } from "lucide-react";
import { readDoctorUser, type DoctorUser } from "@/lib/seminar-api";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/#about", label: "About Foundation" },
  { href: "/#gallery", label: "Gallery" },
  { href: "/#contact", label: "Contact" },
  { href: "/agenda", label: "Agenda" },
  { href: "/delegates", label: "Delegates" },
  { href: "/verify", label: "Certificate" },
  { href: "/legal", label: "Legal" },
];

const PORTAL_PREFIXES = ["/doctor", "/judge", "/scanner", "/staff", "/support", "/admin"];

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<DoctorUser | null>(null);

  useEffect(() => {
    setUser(readDoctorUser());
  }, [pathname]);

  if (pathname && PORTAL_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
    return null;
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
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

        <nav className="hidden items-center gap-0.5 xl:flex">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap rounded-lg px-2.5 py-2 text-[13px] font-semibold transition ${
                  active ? "bg-burgundy/10 text-burgundy" : "text-slate-700 hover:bg-slate-100 hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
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

      {open && (
        <div className="border-t border-slate-100 bg-white px-4 pb-5 pt-3 xl:hidden">
          <div className="grid grid-cols-2 gap-1 sm:grid-cols-4">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`rounded-lg px-3 py-2.5 text-sm font-semibold ${
                  pathname === item.href ? "bg-burgundy/10 text-burgundy" : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4 sm:hidden">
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
        </div>
      )}
    </header>
  );
}
