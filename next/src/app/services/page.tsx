import Link from "next/link";
import { ArrowRight, Award, BookOpen, Calendar, QrCode, Radio, ShieldCheck, Video } from "lucide-react";

const SERVICES = [
  { icon: Calendar, title: "National Ayurvedic Seminars", desc: "Annual flagship conferences with distinguished Vaidyas, clinical talks, and interactive Q&A.", href: "/agenda" },
  { icon: QrCode, title: "Instant QR e-Ticket & Gate Check-In", desc: "Paperless registration passes with instant gate verification and multi-day attendance tracking.", href: "/doctor?tab=ticket" },
  { icon: Award, title: "Verified Digital Certificates", desc: "Automated participant, volunteer, and case-presentation PDF certificates with public QR verification.", href: "/verify" },
  { icon: Video, title: "Recorded Seminar Video Library", desc: "Access HD recorded sessions from national conferences with licensed playback in your Doctor Portal.", href: "/doctor?tab=videos" },
  { icon: Radio, title: "VGMF Online Seminar Hall", desc: "Join live virtual workshops, webinars, and hybrid national sessions directly from your browser.", href: "/hall" },
  { icon: BookOpen, title: "Ayurvedic Publications & Book Desk", desc: "Order official VGMF clinical publications with doorstep shipping or counter pickup.", href: "/track-book" },
];

export default function ServicesPage() {
  return (
    <main className="min-h-screen bg-[#F8FAFC] pb-20">
      <section className="border-b border-slate-200/80 bg-gradient-to-br from-white via-[#F8FAFC] to-[#EFF6FF] py-12 text-ink">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-burgundy/20 bg-burgundy/5 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-burgundy">
            <ShieldCheck className="h-3.5 w-3.5" /> Foundation Academic Services
          </span>
          <h1 className="mt-4 font-serif text-3xl font-bold sm:text-5xl">Seminar Services &amp; Facilities</h1>
          <p className="mt-3 max-w-2xl text-sm text-slate-600 sm:text-base">
            Everything Vaidya Gogate Memorial Foundation provides for Ayurvedic doctors, students, researchers, and delegates.
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((s) => (
            <Link key={s.title} href={s.href} className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:-translate-y-0.5 hover:border-burgundy/40 hover:shadow-md">
              <div>
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-burgundy/10 text-burgundy transition group-hover:bg-burgundy group-hover:text-white">
                  <s.icon className="h-5 w-5" />
                </span>
                <h2 className="mt-4 font-serif text-xl font-bold text-ink">{s.title}</h2>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">{s.desc}</p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-burgundy">
                Open <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
