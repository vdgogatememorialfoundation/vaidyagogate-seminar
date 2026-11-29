export interface Speaker {
  name: string;
  role?: string;
  seminar?: string;
  org?: string;
  image?: string;
  bio?: string;
}

export interface GalleryImage {
  src: string;
  caption?: string;
  year?: string;
}

export interface GalleryYearGroup {
  year: string;
  title: string;
  youtubePlaylistUrl?: string;
  youtubePlaylistLabel?: string;
  images: GalleryImage[];
}

export interface SiteCms {
  tickerText?: string;
  bannerImage?: string;
  scrollingAnnouncements?: string[];
  aboutSections?: { heading?: string; title?: string; body?: string; content?: string }[];
  socialLinks?: Record<string, string>;
  pastSeminarGallery?: GalleryImage[];
  seminarGalleryYears?: GalleryYearGroup[];
  doctorUpdates?: { title?: string; body?: string; date?: string }[];
  publicNotices?: { title?: string; body?: string; date?: string }[];
  reviews?: { name?: string; role?: string; text?: string; rating?: number }[];
  hero?: { title?: string; subtitle?: string; badge?: string; ctaText?: string };
  heroStats?: { value: string; label: string }[];
  foundedYear?: string | number;
  featureCards?: { title?: string; description?: string; body?: string }[];
  contact?: { email?: string; phone?: string; address?: string; whatsapp?: string };
  speakers?: Speaker[];
  faq?: { q?: string; question?: string; a?: string; answer?: string }[];
  footer?: { copyright?: string; tagline?: string };
}

export interface Seminar {
  id: number;
  title: string;
  description?: string;
  event_date?: string;
  end_date?: string;
  registration_start?: string;
  registration_end?: string;
  venue?: string;
  location?: string;
  price?: number;
  capacity?: number;
  event_category?: string;
  event_end_date?: string;
  fee?: number;
  amount?: number;
  registration_fee?: number;
  is_active?: number | boolean;
  banner_url?: string;
  status?: string;
  mode?: string;
}

export interface DoctorUser {
  id: number;
  user_id?: number;
  user_id_string?: string;
  email?: string;
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  name?: string;
  phone?: string;
  role?: string;
}

const SERVER_ORIGIN = process.env.SEMINAR_BACKEND_URL || "http://127.0.0.1:3000";

export function apiBase(): string {
  return typeof window === "undefined" ? SERVER_ORIGIN : "";
}

export async function fetchSiteCms(): Promise<SiteCms> {
  try {
    const res = await fetch(`${apiBase()}/api/public/site-cms`, { cache: "no-store" });
    if (!res.ok) return {};
    return await res.json();
  } catch {
    return {};
  }
}

export async function fetchSeminars(): Promise<{ portalYear?: number; seminars: Seminar[] }> {
  try {
    const res = await fetch(`${apiBase()}/api/seminars`, { cache: "no-store" });
    if (!res.ok) return { seminars: [] };
    const data = await res.json();
    if (Array.isArray(data)) return { seminars: data };
    return {
      portalYear: data.portalYear,
      seminars: Array.isArray(data.seminars) ? data.seminars : [],
    };
  } catch {
    return { seminars: [] };
  }
}

export function resolveMediaUrl(url?: string): string {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) return url;
  return url.startsWith("/") ? url : `/${url}`;
}

export function groupSpeakersByEvent(speakers: Speaker[] = []): { event: string; speakers: Speaker[] }[] {
  const map = new Map<string, Speaker[]>();
  for (const sp of speakers) {
    if (!sp || !sp.name) continue;
    const ev = (sp.seminar || "National Ayurvedic Seminar").trim() || "National Ayurvedic Seminar";
    if (!map.has(ev)) map.set(ev, []);
    map.get(ev)!.push(sp);
  }
  return Array.from(map.entries()).map(([event, list]) => ({ event, speakers: list }));
}

export function getGalleryGroups(cms: SiteCms): GalleryYearGroup[] {
  const years = Array.isArray(cms.seminarGalleryYears) ? cms.seminarGalleryYears : [];
  const validYears = years
    .map((g) => ({
      year: String(g.year || "Archive"),
      title: g.title || `National Seminar ${g.year || ""}`.trim(),
      youtubePlaylistUrl: g.youtubePlaylistUrl || "",
      youtubePlaylistLabel: g.youtubePlaylistLabel || "Watch Seminar Playlist",
      images: (Array.isArray(g.images) ? g.images : [])
        .map((img: any) => ({
          src: resolveMediaUrl(img?.src || img?.image || img?.url || ""),
          caption: img?.caption || "",
          year: String(g.year || ""),
        }))
        .filter((img) => Boolean(img.src)),
    }))
    .filter((g) => g.images.length > 0 || Boolean(g.youtubePlaylistUrl));

  if (validYears.length > 0) return validYears;

  const past = Array.isArray(cms.pastSeminarGallery) ? cms.pastSeminarGallery : [];
  const byYear = new Map<string, GalleryImage[]>();
  for (const item of past as any[]) {
    const src = resolveMediaUrl(item?.src || item?.image || item?.url || "");
    if (!src) continue;
    const yr = String(item?.year || "Past Seminars");
    if (!byYear.has(yr)) byYear.set(yr, []);
    byYear.get(yr)!.push({ src, caption: item?.caption || "", year: yr });
  }
  return Array.from(byYear.entries()).map(([year, images]) => ({
    year,
    title: `National Seminar ${year}`,
    images,
  }));
}

export function formatSeminarDate(dateStr?: string): string {
  if (!dateStr) return "Dates TBA";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function readDoctorUser(): DoctorUser | null {
  if (typeof window === "undefined") return null;
  const keys = ["seminar_doctor_user"];
  for (const k of keys) {
    try {
      const raw = window.localStorage.getItem(k);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (parsed && (parsed.id || parsed.user_id)) {
        return {
          ...parsed,
          id: Number(parsed.id || parsed.user_id),
        };
      }
    } catch {}
  }
  return null;
}

export function saveDoctorUser(user: DoctorUser | null) {
  if (typeof window === "undefined") return;
  if (!user) {
    window.localStorage.removeItem("doctorUser");
    window.localStorage.removeItem("vgmf_doctor_user");
    window.localStorage.removeItem("user");
    window.localStorage.removeItem("seminar_doctor_user");
    return;
  }
  const normalized = {
    ...user,
    id: Number(user.id || user.user_id),
    login_at: (user as any).login_at || (user as any).last_login_at || new Date().toISOString(),
  };
  const str = JSON.stringify(normalized);
  window.localStorage.setItem("doctorUser", str);
  window.localStorage.setItem("user", str);
  window.localStorage.setItem("seminar_doctor_user", str);
}

export function getSeminarRegistrationState(sem?: Partial<Seminar> | null): {
  open: boolean;
  code: "open" | "closed" | "completed" | "upcoming";
  label: string;
} {
  if (!sem) return { open: false, code: "closed", label: "Registrations Closed" };
  if (sem.is_active === false || sem.is_active === 0) {
    return { open: false, code: "closed", label: "Registrations Closed" };
  }
  const now = Date.now();
  const evEnd = sem.event_end_date || sem.end_date || sem.event_date;
  if (evEnd) {
    const t = new Date(evEnd).getTime();
    if (!Number.isNaN(t) && t < now) {
      return { open: false, code: "completed", label: "Event Completed · Registrations Closed" };
    }
  }
  if (sem.registration_end) {
    const t = new Date(sem.registration_end).getTime();
    if (!Number.isNaN(t) && t < now) {
      return { open: false, code: "closed", label: "Registrations Closed" };
    }
  }
  if (sem.registration_start) {
    const t = new Date(sem.registration_start).getTime();
    if (!Number.isNaN(t) && t > now) {
      return { open: false, code: "upcoming", label: "Registrations Opening Soon" };
    }
  }
  return { open: true, code: "open", label: "Registrations Open" };
}
