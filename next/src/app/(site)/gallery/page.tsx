import { Images } from "lucide-react";
import { fetchSiteCms, getGalleryGroups } from "@/lib/seminar-api";
import GalleryClient from "@/components/GalleryClient";

export const dynamic = "force-dynamic";

export default async function GalleryPage() {
  const cms = await fetchSiteCms();
  const groups = getGalleryGroups(cms);

  return (
    <main className="min-h-screen bg-[#FBF8F1] pb-20">
      <section className="border-b border-slate-200/80 bg-gradient-to-br from-white via-[#FBF8F1] to-[#EFF6FF] py-12 text-ink">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-burgundy/20 bg-burgundy/5 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-burgundy">
            <Images className="h-3.5 w-3.5" /> Event Archives & Videos
          </span>
          <h1 className="mt-4 font-serif text-3xl font-bold tracking-tight sm:text-5xl">
            Seminar Photo & Video Gallery
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Relive highlights, scientific sessions, case presentations, and felicitation ceremonies from past VGMF National Seminars.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
        <GalleryClient groups={groups} />
      </section>
    </main>
  );
}
