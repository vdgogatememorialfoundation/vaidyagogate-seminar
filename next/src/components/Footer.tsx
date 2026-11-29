"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const PORTAL_PREFIXES = ["/doctor", "/judge", "/scanner", "/staff", "/support", "/admin", "/hall"];

export default function Footer() {
  const pathname = usePathname();
  if (pathname && PORTAL_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"))) return null;

  return (
    <footer className="border-t border-slate-200 bg-[#F8FAFC] text-slate-700">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="flex items-center gap-3">
            <img
              src="/api/branding/logo/file"
              alt="Vaidya Gogate Memorial Foundation"
              className="h-10 w-10 rounded-xl border border-slate-200 bg-white object-contain p-0.5"
            />
            <p className="font-serif text-xl font-bold text-ink">Vaidya Gogate Memorial Foundation</p>
          </div>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600">
            Official National Ayurvedic Seminar, Case Presentation, Clinical Video Library, and Verified E-Certificate platform.
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
            <a href="https://vaidyagogate.org" className="rounded-full border border-slate-200 bg-white px-3 py-1 hover:border-burgundy hover:text-blue-700">vaidyagogate.org</a>
            <a href="https://autism.vaidyagogate.org" className="rounded-full border border-slate-200 bg-white px-3 py-1 hover:border-burgundy hover:text-blue-700">autism.vaidyagogate.org</a>
            <a href="https://fellowship.vaidyagogate.org" className="rounded-full border border-slate-200 bg-white px-3 py-1 hover:border-burgundy hover:text-blue-700">fellowship.vaidyagogate.org</a>
          </div>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-ink">Seminar Links</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/#about" className="hover:text-blue-700">About Foundation</Link></li>
            <li><Link href="/agenda" className="hover:text-blue-700">Agenda</Link></li>
            <li><Link href="/#contact" className="hover:text-blue-700">Contact</Link></li>
            <li><Link href="/speakers" className="hover:text-blue-700">Distinguished Speakers</Link></li>
            <li><Link href="/gallery" className="hover:text-blue-700">Gallery &amp; Archives</Link></li>
            <li><Link href="/delegates" className="hover:text-blue-700">Participant Verification</Link></li>
            <li><Link href="/verify" className="hover:text-blue-700">Verify E-Certificate</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-ink">Delegate Support</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/doctor" className="hover:text-blue-700">Doctor&apos;s Portal</Link></li>
            <li><Link href="/login?mode=signup" className="hover:text-blue-700">Create Account</Link></li>
            <li><Link href="/legal/terms" className="hover:text-blue-700">Terms &amp; Conditions</Link></li>
            <li><Link href="/legal/privacy" className="hover:text-blue-700">Privacy Policy</Link></li>
            <li><Link href="/legal/refund" className="hover:text-blue-700">Refund Policy</Link></li>
            <li><Link href="/legal/cancellation" className="hover:text-blue-700">Cancellation Policy</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} Vaidya Gogate Memorial Foundation, Pune. All rights reserved.
      </div>
    </footer>
  );
}
