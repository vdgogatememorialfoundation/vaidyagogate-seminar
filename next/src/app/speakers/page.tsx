import Link from "next/link";
import { ArrowRight, Mic2 } from "lucide-react";
import { fetchSiteCms, groupSpeakersByEvent } from "@/lib/seminar-api";
import SpeakersClient from "@/components/SpeakersClient";

export const dynamic = "force-dynamic";

export default async function SpeakersPage() {
  const cms = await fetchSiteCms();
  const groups = groupSpeakersByEvent(cms.speakers || []);

  return (
    <main className="min-h-screen bg-[#F8FAFC] pb-20">
      <section className="border-b border-slate-200/80 bg-gradient-to-br from-white via-[#F8FAFC] to-[#EFF6FF] py-12 text-ink">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-burgundy/20 bg-burgundy/5 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-burgundy">
            <Mic2 className="h-3.5 w-3.5" /> Event-by-Event Faculty Directory
          </span>
          <h1 className="mt-4 font-serif text-3xl font-bold tracking-tight sm:text-5xl">
            Distinguished Seminar Speakers
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Explore our esteemed Ayurvedic scholars, clinicians, and researchers organized event by event across VGMF National Seminars.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
        <SpeakersClient groups={groups} />

        <div className="mt-14 flex flex-col items-center justify-between gap-4 rounded-2xl border border-burgundy/20 bg-white p-6 text-center shadow-xs sm:flex-row sm:text-left">
          <div>
            <h3 className="font-serif text-xl font-bold text-ink">Want to attend the upcoming sessions?</h3>
            <p className="mt-1 text-sm text-slate-600">Register through the Doctor Portal to receive your QR e-Ticket & official Certificate.</p>
          </div>
          <Link
            href="/doctor?tab=seminars"
            className="inline-flex items-center gap-2 rounded-full bg-burgundy px-6 py-3 text-sm font-bold text-white transition hover:bg-burgundy-dark"
          >
            Register for Seminars <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </main>
  );
}
