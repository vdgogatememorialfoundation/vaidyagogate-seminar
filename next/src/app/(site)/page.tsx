import Link from "next/link";
import SiteLightboxPopup from "@/components/SiteLightboxPopup";
import HeroBannerSlider, { type MarketingBannerSlide } from "@/components/HeroBannerSlider";
import LiveEventsSection from "@/components/LiveEventsSection";
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  HelpCircle,
  Images,
  LayoutDashboard,
  Mail,
  MapPin,
  MessageCircle,
  Mic2,
  Phone,
  PlayCircle,
  QrCode,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  Video,
  XCircle,
} from "lucide-react";
import {
  fetchSeminars,
  fetchSiteCms,
  formatSeminarDate,
  getGalleryGroups,
  getSeminarRegistrationState,
  groupSpeakersByEvent,
  resolveMediaUrl,
} from "@/lib/seminar-api";

export const dynamic = "force-dynamic";

async function fetchMarketingData(): Promise<{ banners: MarketingBannerSlide[]; carousel?: { autoSlideMs?: number } }> {
  try {
    const base = process.env.SEMINAR_API_ORIGIN || "http://127.0.0.1:3000";
    const res = await fetch(`${base}/api/public/marketing`, { cache: "no-store" });
    if (!res.ok) return { banners: [] };
    const data = await res.json();
    return {
      banners: Array.isArray(data?.banners) ? data.banners : [],
      carousel: data?.carousel || undefined,
    };
  } catch {
    return { banners: [] };
  }
}

type TickerItem = { text: string; link?: string; pdf?: string };

export default async function HomePage() {
  const [cmsRaw, semData, marketingData] = await Promise.all([fetchSiteCms(), fetchSeminars(), fetchMarketingData()]);
  const cms: any = cmsRaw || {};
  const seminars = semData.seminars || [];
  const featured = seminars[0];
  const featuredReg = getSeminarRegistrationState(featured);
  const speakerGroups = groupSpeakersByEvent(cms.speakers || []);
  const galleryGroups = getGalleryGroups(cms);
  const firstGallery = galleryGroups[0];

  const now = Date.now();
  const seminarAnnouncements: TickerItem[] = (Array.isArray(cms.scrollingAnnouncements) ? cms.scrollingAnnouncements : [])
    .filter((x: any) => {
      if (!x || (typeof x !== "string" && !x.title && !x.body)) return false;
      if (x.enabled === false || x.enabled === "0") return false;
      const ex = x.expiresAt || x.expiry;
      return !(ex && new Date(String(ex)).getTime() < now);
    })
    .sort((x: any, y: any) => (Number(y?.priority) || 0) - (Number(x?.priority) || 0))
    .map((x: any) => (typeof x === "string" ? { text: x } : { text: x.title || x.body, link: x.link, pdf: x.pdf }));
  const tickerList: TickerItem[] =
    seminarAnnouncements.length > 0
      ? seminarAnnouncements
      : [
          ...(cms.tickerText ? [{ text: String(cms.tickerText) }] : []),
          ...(Array.isArray(cms.publicNotices) ? cms.publicNotices : [])
            .filter((n: any) => n?.title)
            .map((n: any) => ({ text: String(n.title).trim(), pdf: n.pdf })),
        ];

  const aboutSections = cms.aboutSections || [];
  const faqs = cms.faq || [];
  const reviews = cms.reviews || [];
  const notices = Array.isArray(cms.publicNotices) ? cms.publicNotices : [];
  const reels = Array.isArray(cms.videoReels) ? cms.videoReels : [];
  const featureCards = Array.isArray(cms.featureCards) && cms.featureCards.length > 0 ? cms.featureCards : [];
  const contact = cms.contact || {};

  const stats =
    cms.heroStats && cms.heroStats.length > 0
      ? cms.heroStats
      : [
          { value: "24+", label: "Years of Ayurvedic Legacy" },
          { value: "5,000+", label: "Ayurvedic Doctors & Scholars" },
          { value: "100%", label: "QR e-Tickets & PDF Certificates" },
          { value: "4", label: "Unified VGMF Portals" },
        ];

  return (
    <main className="min-h-screen bg-[#FBF8F1]">
      <SiteLightboxPopup lightbox={cms.lightbox} />
      {tickerList.length > 0 && (
        <div className="overflow-hidden border-b border-border bg-gradient-to-r from-[#F7F3EA] to-[#FFFBEB]" aria-label="Seminar announcements">
          <div className="mx-auto flex max-w-7xl items-center gap-4 px-5 py-2.5">
            <span className="shrink-0 rounded-lg bg-burgundy px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.1em] text-white">
              Live
            </span>
            <div className="flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_4%,#000_96%,transparent)]">
              <div className="vgmf-marquee-track gap-8">
                {[...tickerList, ...tickerList].map((it, i) => (
                  <span key={i} className="shrink-0 whitespace-nowrap text-sm font-semibold text-ink" aria-hidden={i >= tickerList.length}>
                    {it.link ? (
                      <a href={it.link} className="text-burgundy hover:underline">{it.text}</a>
                    ) : (
                      it.text
                    )}
                    {it.pdf && (
                      <a
                        href={it.pdf.startsWith("/") || it.pdf.startsWith("http") ? it.pdf : `/uploads/${it.pdf}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-2 text-xs font-bold text-burgundy hover:underline"
                      >
                        PDF
                      </a>
                    )}
                    <span className="ml-8 text-gold">•</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Official Seminar Banner Slideshow (from /api/public/marketing) */}
      <HeroBannerSlider
        banners={marketingData.banners}
        autoSlideMs={marketingData.carousel?.autoSlideMs || 5500}
      />

      {/* Executive Bright Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-white via-[#FBF8F1] to-[#EFF6FF] text-ink">
        <svg className="pointer-events-none absolute right-0 top-0 h-full w-1/2 opacity-[0.07] text-[#0B1F3A]" aria-hidden="true">
          <defs>
            <pattern id="vgmf-dots" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.5" fill="currentColor" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#vgmf-dots)" />
        </svg>
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-gold/30/35 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto max-w-5xl px-4 py-14 text-center sm:px-6 lg:py-16">
          <span className="inline-flex items-center gap-2 rounded-full border border-burgundy/20 bg-burgundy/5 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-burgundy">
            <Sparkles className="h-3.5 w-3.5" />
            Vaidya Gogate Memorial Foundation · Est. {cms.foundedYear || "2017"}
          </span>
          <h1 className="mt-5 font-serif text-4xl font-bold leading-tight tracking-tight text-ink sm:text-5xl lg:text-[3.4rem]">
            {cms.hero?.title || "National Ayurvedic Seminar & Academic Portal"}
          </h1>
          <p className="mx-auto mt-4 max-w-3xl text-base leading-relaxed text-slate-600 sm:text-lg">
            {cms.hero?.subtitle ||
              "Advancing classical Ayurveda through national conferences, clinical case presentations, recorded seminar lectures, instant QR e-Tickets, and verified digital certificates."}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/doctor"
              className="inline-flex items-center gap-2 rounded-full bg-burgundy px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-burgundy-dark"
            >
              <LayoutDashboard className="h-4 w-4" />
              Open Doctor Portal
            </Link>
            <Link
              href="/agenda"
              className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-6 py-3.5 text-sm font-bold text-ink shadow-xs transition hover:border-burgundy hover:text-burgundy"
            >
              View Agenda <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/delegates"
              className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-3.5 text-sm font-semibold text-ink transition hover:border-burgundy hover:text-burgundy"
            >
              <Users className="h-4 w-4 text-burgundy" />
              Delegate Verification
            </Link>
            <Link
              href="/verify"
              className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-3.5 text-sm font-semibold text-ink transition hover:border-burgundy hover:text-burgundy"
            >
              <ShieldCheck className="h-4 w-4 text-burgundy" />
              Verify Certificate
            </Link>
          </div>
        </div>

        {/* Graphic Impact Metrics Strip */}
        <div className="relative border-t border-border bg-white">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-7 sm:px-6 lg:grid-cols-4">
            {stats.slice(0, 4).map((st: any, i: number) => {
              const Icons = [Mic2, Users, Award, ShieldCheck];
              const Icon = Icons[i % Icons.length];
              return (
                <div key={i} className="flex items-center gap-3.5 rounded-2xl border border-border bg-[#FBF8F1] p-4 shadow-2xs transition hover:border-gold">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0B1F3A] text-white shadow-xs">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-serif text-2xl font-bold text-[#0B1F3A] sm:text-3xl">{st.value}</p>
                    <p className="text-xs font-semibold text-slate-600">{st.label}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Dynamic Multi-Event Grid & Live Countdowns (Registration Start/End + Event Start/End) */}
      <LiveEventsSection initialSeminars={seminars} />

      {/* Vertical Official Notice Board & Conference Journey Visual */}
      <section id="agenda" className="scroll-mt-28 mx-auto max-w-7xl px-4 pt-12 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Vertical Notices Board */}
          {notices.length > 0 && (
            <div className="rounded-3xl border border-border bg-white p-6 shadow-xs lg:col-span-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
                <div className="flex items-center gap-2.5 text-[#0B1F3A]">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#8F2D2D]">
                    <Bell className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-[#8F2D2D]">Notice Board</p>
                    <h2 className="font-serif text-lg font-bold text-ink">Official Notices &amp; Downloads</h2>
                  </div>
                </div>
                <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-bold text-[#0B1F3A]">
                  {notices.length} Updates
                </span>
              </div>
              <div className="mt-4 flex flex-col gap-3">
                {notices.map((n: any, i: number) => (
                  <div
                    key={i}
                    className="flex flex-col gap-2 rounded-2xl border border-slate-200/80 border-l-4 border-l-[#0B1F3A] bg-[#FBF8F1] p-4 transition hover:border-gold"
                  >
                    <h3 className="font-serif text-sm font-bold text-ink">{n.title}</h3>
                    {n.body && <p className="text-xs leading-relaxed text-slate-600">{n.body}</p>}
                    {n.pdf && (
                      <a
                        href={resolveMediaUrl(n.pdf)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex w-fit items-center gap-1.5 rounded-full bg-[#0B1F3A] px-3.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#081A31]"
                      >
                        <FileText className="h-3.5 w-3.5" /> View / Download PDF <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Creative Conference Journey Infographic */}
          <div className={`relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-white via-[#FBF8F1] to-[#EFF6FF] p-6 shadow-xs sm:p-8 ${notices.length > 0 ? "lg:col-span-7" : "lg:col-span-12"}`}>
            <svg className="pointer-events-none absolute -bottom-10 -right-10 h-56 w-56 text-[#0B1F3A]/[0.05]" viewBox="0 0 200 200" fill="none" aria-hidden="true">
              <circle cx="100" cy="100" r="88" stroke="currentColor" strokeWidth="14" strokeDasharray="10 10" />
              <circle cx="100" cy="100" r="56" stroke="currentColor" strokeWidth="10" />
            </svg>
            <div className="relative">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0B1F3A] px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white">
                <Sparkles className="h-3 w-3" /> Seamless Delegate Experience
              </span>
              <h2 className="mt-3 font-serif text-2xl font-bold text-ink sm:text-3xl">
                Your National Seminar Journey
              </h2>
              <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-slate-600 sm:text-sm">
                From paperless online registration to verified digital credentials and lifelong clinical recordings — built for Ayurvedic physicians and scholars.
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {[
                  { step: "01", icon: Users, title: "Register & Manage Profile", desc: "Create your VGMF Doctor account with instant prefill for every national conference." },
                  { step: "02", icon: QrCode, title: "Digital QR Gate Pass", desc: "Receive tamper-proof QR e-Tickets for effortless venue check-in across all seminar days." },
                  { step: "03", icon: Mic2, title: "Keynotes & Case Competition", desc: "Learn from senior Vaidyas and submit clinical cases for jury evaluation." },
                  { step: "04", icon: Award, title: "PDF Certificates & Videos", desc: "Download verified PDF certificates and stream licensed HD seminar recordings." },
                ].map((item) => (
                  <div key={item.step} className="relative rounded-2xl border border-border bg-white p-4 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#0B1F3A]">
                        <item.icon className="h-5 w-5" />
                      </span>
                      <span className="font-mono text-lg font-extrabold text-[#E9D9A6]">{item.step}</span>
                    </div>
                    <h3 className="mt-3 font-serif text-sm font-bold text-ink">{item.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Conference Highlights & Portal Quick Cards */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: QrCode, title: "QR e-Tickets", desc: "Check ticket validity, print official passes & gate check-in history.", href: "/doctor?tab=ticket" },
            { icon: Award, title: "PDF Certificates", desc: "Preview & download official participant and volunteer certificates.", href: "/doctor?tab=certificate" },
            { icon: Video, title: "Seminar Recordings", desc: "Watch licensed HD recordings from national conference sessions.", href: "/doctor?tab=videos" },
            { icon: BookOpen, title: "Case Presentations", desc: "Explore clinical case competition programs & track submissions.", href: "/doctor?tab=abstract" },
          ].map((card) => (
            <Link
              key={card.title}
              href={card.href}
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-burgundy/40 hover:shadow-md"
            >
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-burgundy/10 text-burgundy transition group-hover:bg-burgundy group-hover:text-white">
                <card.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-serif text-lg font-bold text-ink">{card.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{card.desc}</p>
            </Link>
          ))}
        </div>

        {featureCards.length > 0 && (
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {featureCards.map((fc: any, idx: number) => (
              <div key={idx} className="rounded-2xl border border-slate-200/80 bg-white/80 p-5">
                <p className="font-serif text-base font-bold text-burgundy">{fc.title}</p>
                <p className="mt-1 text-xs text-slate-600">{fc.text || fc.description || fc.body}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Video Reels & Highlights */}
      {reels.length > 0 && (
        <section className="border-t border-slate-200/80 bg-white py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <span className="text-xs font-bold uppercase tracking-widest text-gold">Event Highlights</span>
            <h2 className="mt-1 font-serif text-3xl font-bold text-ink">
              {cms.videoReelsSection?.title || "Seminar Reels & Highlights"}
            </h2>
            {cms.videoReelsSection?.subtitle && (
              <p className="mt-1 text-sm text-slate-600">{cms.videoReelsSection.subtitle}</p>
            )}
            <div className="mt-6 grid grid-cols-1 justify-items-center gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 sm:justify-items-start">
              {reels.map((r: any, idx: number) => (
                <div key={idx} className="w-full max-w-[290px] overflow-hidden rounded-2xl border border-slate-200 bg-[#FBF8F1] shadow-xs">
                  {r.videoUrl ? (
                    <video src={resolveMediaUrl(r.videoUrl)} controls playsInline preload="metadata" className="aspect-[9/16] w-full bg-black object-cover" />
                  ) : null}
                  <div className="p-3.5">
                    <h3 className="font-serif text-sm font-bold text-ink">{r.title}</h3>
                    {r.subtitle && <p className="mt-0.5 text-xs text-slate-600">{r.subtitle}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Event-by-Event Speakers Showcase */}
      {speakerGroups.length > 0 && (
        <section className="border-y border-slate-200/80 bg-white py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-gold">
                  <Mic2 className="h-3.5 w-3.5" /> Event-by-Event Faculty
                </span>
                <h2 className="mt-1.5 font-serif text-3xl font-bold text-ink sm:text-4xl">
                  Distinguished Seminar Speakers
                </h2>
              </div>
              <Link
                href="/speakers"
                className="inline-flex items-center gap-2 rounded-full border border-burgundy/30 bg-burgundy/5 px-5 py-2.5 text-xs font-bold text-burgundy transition hover:bg-burgundy hover:text-white"
              >
                View All Event Speakers <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {speakerGroups.slice(0, 2).map((grp) => (
              <div key={grp.event} className="mt-8">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="inline-flex items-center gap-2 font-serif text-xl font-bold text-burgundy">
                    <Calendar className="h-4 w-4" /> {grp.event}
                  </h3>
                  <span className="text-xs font-semibold text-slate-500">{grp.speakers.length} Speakers</span>
                </div>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {grp.speakers.slice(0, 4).map((sp, idx) => (
                    <div key={`${grp.event}-${idx}`} className="overflow-hidden rounded-2xl border border-slate-200 bg-[#FBF8F1] transition hover:shadow-md">
                      <div className="aspect-[4/4] w-full overflow-hidden bg-slate-100">
                        {sp.image ? (
                          <img src={resolveMediaUrl(sp.image)} alt={sp.name} className="h-full w-full object-cover object-top" loading="lazy" />
                        ) : (
                          <div className="flex h-full items-center justify-center font-serif text-3xl font-bold text-burgundy/40">
                            <Users className="h-10 w-10" />
                          </div>
                        )}
                      </div>
                      <div className="p-4">
                        <h4 className="font-serif text-base font-bold text-ink">{sp.name}</h4>
                        {sp.role && <p className="mt-1 line-clamp-2 text-xs text-slate-600">{sp.role}</p>}
                        {sp.org && <p className="mt-1.5 text-[11px] font-bold text-burgundy">{sp.org}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Event Gallery Preview */}
      {firstGallery && firstGallery.images.length > 0 && (
        <section id="gallery" className="scroll-mt-28 mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-gold">
                <Images className="h-3.5 w-3.5" /> {firstGallery.year} Archive
              </span>
              <h2 className="mt-1.5 font-serif text-3xl font-bold text-ink sm:text-4xl">
                {firstGallery.title} Highlights
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {firstGallery.youtubePlaylistUrl && (
                <a
                  href={firstGallery.youtubePlaylistUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-red-700"
                >
                  <PlayCircle className="h-4 w-4" /> YouTube Playlist <ExternalLink className="h-3 w-3" />
                </a>
              )}
              <Link
                href="/gallery"
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-ink transition hover:border-burgundy hover:text-burgundy"
              >
                Full Event Gallery <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {firstGallery.images.slice(0, 6).map((img, i) => (
              <Link key={i} href="/gallery" className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100">
                  <img src={img.src} alt={img.caption || firstGallery.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" loading="lazy" />
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* About Foundation */}
      {aboutSections.length > 0 && (
        <section className="border-y border-slate-200/80 bg-white py-16">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <span className="text-xs font-bold uppercase tracking-widest text-gold">Our Heritage</span>
            {aboutSections.map((sec: any, i: number) => (
              <div key={i} className="mt-2">
                <h2 className="font-serif text-3xl font-bold text-ink"><span id="about" className="scroll-mt-28">{sec.heading || sec.title || "About Vaidya Gogate Memorial Foundation"}</span></h2>
                <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-600 sm:text-base">{sec.body || sec.content}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Testimonials, FAQ & Contact Strip */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 space-y-14">
        {reviews.length > 0 && (
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-gold">Delegate Voices</span>
            <h2 className="mt-1.5 font-serif text-3xl font-bold text-ink">What Doctors Say</h2>
            <div className="mt-6 grid gap-5 md:grid-cols-3">
              {reviews.slice(0, 3).map((r: any, i: number) => (
                <div key={i} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                  <div className="flex gap-0.5 text-amber-500">
                    {Array.from({ length: r.rating || 5 }).map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-amber-400" />
                    ))}
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">“{r.text}”</p>
                  <p className="mt-4 font-serif text-sm font-bold text-ink">{r.name}</p>
                  {r.role && <p className="text-xs text-slate-500">{r.role}</p>}
                </div>
              ))}
            </div>
          </div>
        )}

        {faqs.length > 0 && (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            <div className="flex items-center gap-2 text-burgundy">
              <HelpCircle className="h-5 w-5" />
              <h2 className="font-serif text-2xl font-bold text-ink">Frequently Asked Questions</h2>
            </div>
            <div className="mt-5 divide-y divide-slate-100">
              {faqs.map((f: any, i: number) => (
                <div key={i} className="py-4">
                  <h3 className="text-sm font-bold text-ink">{f.q || f.question}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{f.a || f.answer}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Contact & Live Helpdesk Card */}
        <div className="flex flex-col justify-between gap-6 rounded-3xl border border-border bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:p-8">
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-widest text-gold">Need Assistance?</p>
            <h2 id="contact" className="scroll-mt-28 font-serif text-2xl font-bold text-ink">VGMF Seminar Office</h2>
            <div className="flex flex-wrap gap-4 pt-1 text-xs font-semibold text-slate-600">
              {contact.address && <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-burgundy" /> {contact.address}</span>}
              {contact.phone && <span className="inline-flex items-center gap-1.5"><Phone className="h-3.5 w-3.5 text-burgundy" /> {contact.phone}</span>}
              {contact.email && <span className="inline-flex items-center gap-1.5"><Mail className="h-3.5 w-3.5 text-burgundy" /> {contact.email}</span>}
            </div>
          </div>
          <Link
            href="/login?mode=signup"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-burgundy px-6 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-burgundy-dark"
          >
            <LayoutDashboard className="h-4 w-4" /> Sign Up / Doctor Portal
          </Link>
        </div>
      </section>
    </main>
  );
}
