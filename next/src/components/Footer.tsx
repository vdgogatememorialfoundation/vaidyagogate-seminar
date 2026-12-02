import Link from "next/link";

const EXPLORE = [
  { href: "/seminars", label: "Seminars" },
  { href: "/agenda", label: "Agenda" },
  { href: "/speakers", label: "Speakers" },
  { href: "/gallery", label: "Gallery & archives" },
  { href: "/delegates", label: "Participant verification" },
  { href: "/verify", label: "Verify e-certificate" },
];
const PORTALS = [
  { href: "/doctor", label: "Doctor portal" },
  { href: "/login?mode=signup", label: "Create account" },
  { href: "/support", label: "Help & support" },
  { href: "/track-application", label: "Track application" },
  { href: "/track-shipment", label: "Track shipment" },
];
const LEGAL = [
  { href: "/legal/terms", label: "Terms" },
  { href: "/legal/privacy", label: "Privacy" },
  { href: "/legal/refund", label: "Refund policy" },
  { href: "/legal/cancellation", label: "Cancellation policy" },
];

export default function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-gold/40 bg-paper text-ink">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-ink via-gold to-burgundy" />
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/api/branding/logo/file" alt="" className="h-11 w-auto max-w-[140px] object-contain" />
            <div>
              <p className="font-serif text-2xl font-medium leading-none tracking-tight">Vaidya Gogate</p>
              <p className="mt-1 font-serif text-sm italic text-gold">Memorial Foundation</p>
            </div>
          </div>
          <p className="mt-4 max-w-md font-serif text-lg leading-7 text-ink/80">
            National Ayurvedic seminars, case presentations, clinical video library and verified e-certificates.
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
            {["vaidyagogate.org", "autism.vaidyagogate.org", "fellowship.vaidyagogate.org"].map((d) => (
              <a key={d} href={`https://${d}`} className="rounded-full border border-gold/40 bg-white px-4 py-2 text-burgundy transition hover:border-gold hover:bg-gold/15">
                {d}
              </a>
            ))}
          </div>
        </div>
        <nav aria-label="Footer explore">
          <p className="font-serif text-xl">Explore</p>
          <ul className="mt-3 space-y-1.5">
            {EXPLORE.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-sm text-muted transition hover:text-burgundy">{l.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Footer portals">
          <p className="font-serif text-xl">Delegates</p>
          <ul className="mt-3 space-y-1.5">
            {PORTALS.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="text-sm text-muted transition hover:text-burgundy">{l.label}</a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-gold/30 bg-white/60">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-muted sm:px-6">
          <p>© {new Date().getFullYear()} Vaidya Gogate Memorial Foundation, Pune. All rights reserved.</p>
          <div className="flex flex-wrap gap-4">
            {LEGAL.map((l) => (
              <Link key={l.href} href={l.href} className="transition hover:text-burgundy">{l.label}</Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
