"use client";

import Link from "next/link";
import DoctorCaseSubmissionModule from "@/components/doctor/DoctorCaseSubmissionModule";
import VgmfVerticalPipeline from "@/components/tracking/VgmfVerticalPipeline";
import DoctorSeminarRegistration from "@/components/doctor/DoctorSeminarRegistration";
import { cancelPendingPayment, startSeminarPayment, type PayOutcome } from "@/lib/doctor-payments";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Award,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  HandHeart,
  Home,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  Loader2,
  LogOut,
  Menu,
  MessageSquare,
  MonitorSmartphone,
  PanelLeftClose,
  PanelLeftOpen,
  Printer,
  QrCode,
  Receipt,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Ticket,
  User,
  Video,
  X,
} from "lucide-react";
import {
  formatSeminarDate,
  getSeminarRegistrationState,
  readDoctorUser,
  saveDoctorUser,
  type DoctorUser,
} from "@/lib/seminar-api";

type TabId =
  | "dashboard"
  | "profile"
  | "seminars"
  | "applications"
  | "ticket"
  | "certificate"
  | "abstract"
  | "case-track"
  | "volunteer"
  | "feedback"
  | "videos"
  | "video-subscription"
  | "video-devices"
  | "video-license"
  | "orders"
  | "payments"
  | "receipts"
  | "refunds"
  | "transactions"
  | "support"
  | "reset-pwd";

interface NavItem {
  id: TabId;
  label: string;
  icon: any;
  badgeKey?: string;
}

const NAV_GROUPS: { title: string; ids: TabId[] }[] = [
  { title: "Seminars", ids: ["dashboard", "seminars", "applications", "ticket", "certificate", "feedback"] },
  { title: "Case Presentation & Volunteer", ids: ["abstract", "case-track", "volunteer"] },
  { title: "Seminar Videos", ids: ["videos", "video-subscription", "video-devices", "video-license"] },
  { title: "Orders & Payments", ids: ["orders", "payments", "receipts", "refunds", "transactions"] },
  { title: "Account & Help", ids: ["profile", "support", "reset-pwd"] },
];

const NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "ticket", label: "Participant Tickets", icon: Ticket, badgeKey: "tickets" },
  { id: "certificate", label: "Certificates", icon: Award, badgeKey: "certs" },
  { id: "seminars", label: "Available Seminars", icon: Calendar },
  { id: "applications", label: "Track Applications", icon: ClipboardList },
  { id: "profile", label: "My Profile", icon: User },
  { id: "abstract", label: "Case Presentation", icon: FileText },
  { id: "case-track", label: "Track Case Apps", icon: FileCheck2 },
  { id: "volunteer", label: "Volunteer", icon: HandHeart },
  { id: "feedback", label: "Seminar Feedback", icon: MessageSquare },
  { id: "videos", label: "Seminar Videos", icon: Video },
  { id: "video-subscription", label: "My Subscription", icon: Sparkles },
  { id: "video-devices", label: "My Devices", icon: MonitorSmartphone },
  { id: "video-license", label: "My License ID", icon: ShieldCheck },
  { id: "orders", label: "Orders", icon: ShoppingBag },
  { id: "payments", label: "Payments", icon: CreditCard },
  { id: "receipts", label: "Receipts", icon: Receipt },
  { id: "refunds", label: "Refund Tracking", icon: RotateCcw },
  { id: "transactions", label: "My Transactions", icon: CreditCard },
  { id: "support", label: "Support Tickets", icon: LifeBuoy, badgeKey: "support" },
  { id: "reset-pwd", label: "Change Password", icon: KeyRound },
];

const VALID_TABS = new Set<string>(NAV_ITEMS.map((i) => i.id));

function isTicketExpiredOrInvalid(tk: any): boolean {
  if (!tk) return true;
  if (tk.ticket_expired === true || tk.no_valid_ticket === true || tk.seminar_ended === true) return true;
  if (tk.is_valid === 0 || tk.is_valid === false) return true;
  const st = String(tk.status || tk.registration_status || "").toLowerCase();
  if (["cancelled", "canceled", "refunded", "expired", "revoked", "invalid"].includes(st)) return true;
  const exp = tk.ticket_expires_at || tk.ticket_expires_on || tk.event_end_date;
  if (exp) {
    const t = new Date(exp).getTime();
    if (!Number.isNaN(t) && t < Date.now()) return true;
  }
  return false;
}

async function safeJson(url: string, fallback: any = null) {
  try {
    const res = await fetch(url, { credentials: "include", cache: "no-store" });
    if (!res.ok) return fallback;
    return await res.json();
  } catch {
    return fallback;
  }
}

function TrackingPipeline({
  steps,
}: {
  steps: { label: string; detail?: string; sub?: string; time?: string; done: boolean; active?: boolean; failed?: boolean }[];
}) {
  const firstPending = steps.findIndex((s) => !s.done);
  const mapped = steps.map((s, idx) => ({
    id: `step-${idx}`,
    label: s.label,
    caption: s.detail || s.sub || "",
    time: s.time || "",
    reached: Boolean(s.done),
    active: s.active !== undefined ? Boolean(s.active) : idx === firstPending,
    failed: Boolean(s.failed),
  }));
  const anyFailed = mapped.some((m) => m.failed);
  return <VgmfVerticalPipeline stages={mapped} failed={anyFailed} />;
}



function certYearOf(cert: any): number | null {
  const y = Number(cert?.portal_year) || new Date(cert?.event_date || cert?.issued_at || cert?.created_at || "").getFullYear();
  return Number.isFinite(y) && y > 2000 ? y : null;
}

function videoDuration(sec: any) {
  const total = Math.round(Number(sec) || 0);
  if (!total) return "";
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s2 = total % 60;
  return h ? `${h}h ${m}m` : `${m}:${String(s2).padStart(2, "0")}`;
}

export default function DoctorDashboardShell() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [user, setUser] = useState<DoctorUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>("dashboard");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Live portal data
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<any>({});
  const [profile, setProfile] = useState<any>({});
  const [seminars, setSeminars] = useState<any[]>([]);
  const [eligibilityMap, setEligibilityMap] = useState<Record<number, any>>({});
  const [applications, setApplications] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [certificates, setCertificates] = useState<any[]>([]);
  const [volCertificates, setVolCertificates] = useState<any[]>([]);
  const [certTracking, setCertTracking] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [refunds, setRefunds] = useState<any[]>([]);
  const [bookOrders, setBookOrders] = useState<any[]>([]);
  const [casePrograms, setCasePrograms] = useState<any[]>([]);
  const [caseApps, setCaseApps] = useState<any[]>([]);
  const [volunteers, setVolunteers] = useState<any[]>([]);
  const [feedbackSeminars, setFeedbackSeminars] = useState<any[]>([]);
  const [supportTickets, setSupportTickets] = useState<any[]>([]);
  const [videoDevices, setVideoDevices] = useState<any[]>([]);
  const [videoLicense, setVideoLicense] = useState<string>("");
  const [videoDeviceLimit, setVideoDeviceLimit] = useState<number>(2);
  const [videoLibrary, setVideoLibrary] = useState<any[]>([]);
  const [accountInfo, setAccountInfo] = useState<any>(null);
  const [pastFeedback, setPastFeedback] = useState<any[]>([]);
  const [bookConfig, setBookConfig] = useState<any>(null);
  const [notices, setNotices] = useState<any[]>([]);
  const [registerSeminar, setRegisterSeminar] = useState<any | null>(null);
  const [payingRegId, setPayingRegId] = useState<number | null>(null);
  const [payQr, setPayQr] = useState<{ regId: number; url: string; amount?: number; message: string } | null>(null);
  const [allowedTabs, setAllowedTabs] = useState<Set<string> | null>(null);

  // Interactive modals & form states
  const [ticketPreviewUrl, setTicketPreviewUrl] = useState<string | null>(null);
  const [ticketPreviewTitle, setTicketPreviewTitle] = useState<string>("");
  const [certPreviewDownloadUrl, setCertPreviewDownloadUrl] = useState<string | null>(null);
  const [loadingCertPreview, setLoadingCertPreview] = useState<boolean>(false);
  const [playingVideo, setPlayingVideo] = useState<{ id?: string | number; title: string; url: string; watermark?: string } | null>(null);
  const [loadingVideoId, setLoadingVideoId] = useState<number | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<any | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  // Profile form
  const [profileForm, setProfileForm] = useState({
    specialization: "",
    registration_no: "",
    qualifications: "",
    experience_years: "",
    hospital_name: "",
    contact_number: "",
    bio: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [certYear, setCertYear] = useState<number | null>(null);

  // Support ticket create & thread
  const [newTicket, setNewTicket] = useState({ category: "general", subject: "", description: "", priority: "normal" });
  const [creatingTicket, setCreatingTicket] = useState(false);
  const [showNewTicketModal, setShowNewTicketModal] = useState(false);
  const [selectedSupportTicket, setSelectedSupportTicket] = useState<any | null>(null);
  const [replyText, setReplyText] = useState("");
  const [sendingReply, setSendingReply] = useState(false);

  // Feedback form
  const [feedbackForm, setFeedbackForm] = useState({ seminarId: "", rating: "5", comments: "" });
  const [feedbackCfg, setFeedbackCfg] = useState<any>(null);
  const [feedbackAnswers, setFeedbackAnswers] = useState<Record<string, any>>({});
  const [supplementalPayments, setSupplementalPayments] = useState<any[]>([]);
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  // Password form
  const [pwdForm, setPwdForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [savingPwd, setSavingPwd] = useState(false);

  const showToast = useCallback((type: "ok" | "err", msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  }, []);

  // Sync tab from URL & browser Back button
  useEffect(() => {
    const rawHash = typeof window !== "undefined" ? window.location.hash.replace(/^#(tab-)?/, "") : "";
    const hashTab = rawHash === "pay" ? "payments" : rawHash;
    const qTab = searchParams.get("tab") || hashTab;
    if (qTab && VALID_TABS.has(qTab)) {
      setActiveTab(qTab as TabId);
    }
  }, [searchParams]);

  useEffect(() => {
    const onPop = () => {
      const sp = new URLSearchParams(window.location.search);
      const t = sp.get("tab") || "dashboard";
      if (VALID_TABS.has(t)) setActiveTab(t as TabId);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);


  useEffect(() => {
    if (!user?.id || !seminars.length) return;
    let cancelled = false;
    (async () => {
      const entries = await Promise.all(
        seminars.map(async (s: any) => {
          try {
            const res = await fetch(`/api/doctor/seminars/${s.id}/eligibility?userId=${encodeURIComponent(String(user.id))}`, { credentials: "include" });
            if (!res.ok) return [Number(s.id), null] as const;
            const data = await res.json();
            return [Number(s.id), data] as const;
          } catch {
            return [Number(s.id), null] as const;
          }
        })
      );
      if (cancelled) return;
      const map: Record<number, any> = {};
      for (const [id, data] of entries) {
        if (data) map[id] = data;
      }
      setEligibilityMap(map);
    })();
    return () => { cancelled = true; };
  }, [user?.id, seminars]);

  const switchTab = useCallback((tab: TabId) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    if (typeof window !== "undefined") {
      const url = tab === "dashboard" ? "/doctor" : `/doctor?tab=${tab}`;
      window.history.pushState({ tab }, "", url);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  // Auth check (localStorage + SSO session)
  useEffect(() => {
    let active = true;
    (async () => {
      let u = readDoctorUser();
      if (!u) {
        const sso = await safeJson("/api/auth/sso/session", null);
        if (sso && (sso.user || sso.id)) {
          const su = sso.user || sso;
          if (su.id || su.user_id) {
            u = { ...su, id: Number(su.id || su.user_id) };
            saveDoctorUser(u);
          }
        }
      }
      if (u && (!Number.isFinite(Number(u.id)) || Number(u.id) <= 0) && u.user_id_string) {
        const resolved = await safeJson(`/api/doctor/portal-access/by-portal-id/${encodeURIComponent(u.user_id_string)}`, null);
        if (resolved && (resolved.user_id || resolved.id)) {
          u = { ...u, id: Number(resolved.user_id || resolved.id) };
          saveDoctorUser(u);
        }
      }
      if (active) {
        setUser(u);
        setAuthChecked(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Fetch all live data for logged-in doctor
  const loadPortalData = useCallback(async (uid: number) => {
    setLoading(true);
    const [
      dStats,
      dProfile,
      dSeminars,
      dApps,
      dTickets,
      dCerts,
      dVolCerts,
      dCertTrack,
      dOrders,
      dRefunds,
      dBooks,
      dCaseProgs,
      dCaseApps,
      dVols,
      dFeedSems,
      dSupport,
      dDevices,
      dNotices,
      dVidLib,
      dAccount,
      dPastFb,
      dBookCfg,
    ] = await Promise.all([
      safeJson(`/api/doctor/dashboard-stats/${uid}`, {}),
      safeJson(`/api/doctor/profile/${uid}`, {}),
      safeJson("/api/seminars", { seminars: [] }),
      safeJson(`/api/applications/${uid}`, { applications: [] }),
      safeJson(`/api/doctor/event-tickets/${uid}`, []),
      safeJson(`/api/doctor/certificates/${uid}`, []),
      safeJson(`/api/doctor/volunteer-certificates/${uid}`, []),
      safeJson(`/api/doctor/certificate-tracking/${uid}`, []),
      safeJson(`/api/doctor/orders/${uid}`, []),
      safeJson(`/api/doctor/cancellation-requests?userId=${uid}`, []),
      safeJson(`/api/doctor/book-orders?userId=${uid}`, []),
      safeJson("/api/case/programs", []),
      safeJson(`/api/doctor/case/applications/${uid}`, { applications: [] }),
      safeJson(`/api/doctor/volunteer-assignments/${uid}`, []),
      safeJson(`/api/feedback/eligible-seminars/${uid}`, []),
      safeJson(`/api/support-ticket/user/${uid}`, []),
      safeJson(`/api/doctor/videos/devices?userId=${uid}`, {}),
      safeJson("/api/notices", []),
      safeJson(`/api/doctor/videos?userId=${uid}`, { years: [] }),
      safeJson(`/api/doctor/account/${uid}`, null),
      safeJson(`/api/feedback/user/${uid}`, []),
      safeJson("/api/public/book-sales/config", null),
    ]);

    setStats(dStats || {});
    setProfile(dProfile || {});
    setProfileForm({
      specialization: dProfile?.specialization || "",
      registration_no: dProfile?.registration_no || "",
      qualifications: dProfile?.qualifications || "",
      experience_years: dProfile?.experience_years ? String(dProfile.experience_years) : "",
      hospital_name: dProfile?.hospital_name || "",
      contact_number: dProfile?.contact_number || "",
      bio: dProfile?.bio || "",
    });
    setSeminars(Array.isArray(dSeminars) ? dSeminars : dSeminars?.seminars || []);
    setApplications(Array.isArray(dApps) ? dApps : dApps?.applications || []);
    setTickets(Array.isArray(dTickets) ? dTickets : []);
    setCertificates(Array.isArray(dCerts) ? dCerts : []);
    setVolCertificates(Array.isArray(dVolCerts) ? dVolCerts : []);
    setCertTracking(Array.isArray(dCertTrack) ? dCertTrack : []);
    setOrders(Array.isArray(dOrders) ? dOrders : []);
    setRefunds(Array.isArray(dRefunds) ? dRefunds : []);
    setBookOrders(Array.isArray(dBooks) ? dBooks : []);
    setCasePrograms(Array.isArray(dCaseProgs) ? dCaseProgs : []);
    setCaseApps(Array.isArray(dCaseApps) ? dCaseApps : dCaseApps?.applications || []);
    setVolunteers(Array.isArray(dVols) ? dVols : []);
    setFeedbackSeminars(Array.isArray(dFeedSems) ? dFeedSems : []);
    setSupportTickets(Array.isArray(dSupport) ? dSupport : []);
    setVideoDevices(Array.isArray(dDevices) ? dDevices : dDevices?.devices || []);
    setVideoLicense(dDevices?.license || "");
    setVideoDeviceLimit(Number(dDevices?.limit || 2));
    setVideoLibrary(Array.isArray(dVidLib?.years) ? dVidLib.years : []);
    setAccountInfo(dAccount || null);
    setPastFeedback(Array.isArray(dPastFb) ? dPastFb : []);
    setBookConfig(dBookCfg || null);
    setNotices(Array.isArray(dNotices) ? dNotices : []);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (user?.id) {
      loadPortalData(user.id);
    }
  }, [user, loadPortalData]);

  useEffect(() => {
    if (!user?.id) return;
    const url =
      Number(user.id) > 0
        ? `/api/doctor/portal-access/${user.id}`
        : `/api/doctor/portal-access/by-portal-id/${encodeURIComponent(user.user_id_string || "")}`;
    safeJson(url, null).then((d: any) => {
      if (d && Array.isArray(d.allowedTabs)) setAllowedTabs(new Set(d.allowedTabs.map(String)));
    });
  }, [user]);

  const handlePayOutcome = useCallback(
    (regId: number, o: PayOutcome) => {
      setPayingRegId(null);
      if (o.kind === "qr") {
        setPayQr({ regId, url: o.qrImageUrl, amount: o.amount, message: o.message });
        return;
      }
      if (o.kind === "opened" || o.kind === "dismissed") return;
      showToast(o.kind === "error" ? "err" : "ok", o.message);
      if ((o.kind === "paid" || o.kind === "manual") && user?.id) loadPortalData(user.id);
    },
    [showToast, user, loadPortalData]
  );

  const payForApplication = useCallback(
    async (app: any) => {
      if (!user?.id) return;
      const regId = Number(app.id);
      setPayingRegId(regId);
      const o = await startSeminarPayment({
        registrationId: regId,
        userId: Number(user.id),
        applicationNo: app.application_no,
        amount: Number(app.payment_amount || app.seminar_price || 0),
        user: user as any,
        onSettled: (r) => handlePayOutcome(regId, r),
      });
      handlePayOutcome(regId, o);
    },
    [user, handlePayOutcome]
  );

  const [payLinkHandled, setPayLinkHandled] = useState(false);
  useEffect(() => {
    if (payLinkHandled || !applications.length) return;
    const regId = Number(searchParams.get("pay_registration") || 0);
    const appNo = String(searchParams.get("pay_app") || "");
    if (!regId && !appNo) return;
    setPayLinkHandled(true);
    const app = applications.find((a: any) => (regId && Number(a.id) === regId) || (appNo && String(a.application_no) === appNo));
    setActiveTab("applications");
    if (app) payForApplication(app);
    else showToast("err", "This payment link doesn't match any of your applications.");
  }, [applications, searchParams, payLinkHandled, payForApplication, showToast]);

  // Combined all downloadable tickets (participant + volunteer)
  const allTickets = useMemo(() => {
    const list: any[] = [...tickets.map((t) => ({ ...t, _kind: "Participant" }))];
    for (const v of volunteers) {
      if (v.volunteer_ticket_id_string && !list.some((x) => x.ticket_id_string === v.volunteer_ticket_id_string)) {
        list.push({
          ticket_row_id: `vol-${v.id}`,
          ticket_id_string: v.volunteer_ticket_id_string,
          seminar_title: v.seminar_title || `Seminar #${v.seminar_id}`,
          status: v.status || "approved",
          qr_code_data: v.volunteer_ticket_id_string,
          _kind: "Volunteer",
        });
      }
    }
    return list;
  }, [tickets, volunteers]);

  const badges: Record<string, number> = {
    tickets: allTickets.length,
    certs: certificates.length + volCertificates.length,
    support: supportTickets.filter((t) => t.status !== "resolved" && t.status !== "closed").length,
  };

  function handleLogout() {
    saveDoctorUser(null);
    fetch("/api/auth/sso/logout", { method: "POST", credentials: "include" }).catch(() => {});
    router.push("/login");
  }

  async function playVideoEpisode(video: any) {
    if (!user?.id) return;
    setLoadingVideoId(video.id);
    try {
      let devId = "";
      try {
        // Reuse existing legacy key if present, else generate valid 32-char lowercase hex ID
        const existing =
          window.localStorage.getItem("vgmf_vid_device_v1") ||
          window.localStorage.getItem("vgmf_video_device_id") ||
          "";
        if (/^[a-f0-9]{16,64}$/i.test(existing)) {
          devId = existing.toLowerCase();
        } else {
          const bytes = new Uint8Array(16);
          window.crypto.getRandomValues(bytes);
          devId = Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
          window.localStorage.setItem("vgmf_vid_device_v1", devId);
          window.localStorage.setItem("vgmf_video_device_id", devId);
        }
      } catch {}
      const res = await fetch(`/api/doctor/videos/${video.id}/session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ userId: user.id, deviceId: devId, deviceLabel: navigator.platform || "Web Browser" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.error) throw new Error(data.error || "Unable to start video session");
      const streamUrl = data.streamUrl || data.playUrl || data.url || data.playbackUrl || (data.token ? `/api/videos/stream/${encodeURIComponent(data.token)}` : "");
      if (!streamUrl) throw new Error("No playback stream URL returned by server.");
      setPlayingVideo({
        id: video.id,
        title: video.title || "Seminar Recording",
        url: streamUrl,
        watermark: data.watermark || `Dr. ${fullName} · ${videoLicense || user.id}`,
      });
    } catch (err: any) {
      showToast("err", err?.message || "Could not open video recording.");
    } finally {
      setLoadingVideoId(null);
    }
  }

  async function previewCertificatePdf(pdfUrl: string, title: string) {
    setLoadingCertPreview(true);
    setTicketPreviewTitle(title);
    setCertPreviewDownloadUrl(pdfUrl);
    try {
      const res = await fetch(pdfUrl, { credentials: "include" });
      if (!res.ok) throw new Error("Unable to load certificate PDF");
      const rawBuf = await res.arrayBuffer();
      const blob = new Blob([rawBuf], { type: "application/pdf" });
      const blobUrl = URL.createObjectURL(blob);
      setTicketPreviewUrl(blobUrl);
    } catch (err: any) {
      showToast("err", err?.message || "Could not preview certificate PDF.");
      window.open(pdfUrl, "_blank", "noopener");
    } finally {
      setLoadingCertPreview(false);
    }
  }

  function openTicketPreview(ticketId: string, label?: string) {
    if (!user?.id) return;
    setTicketPreviewTitle(label || `E-Ticket ${ticketId}`);
    setTicketPreviewUrl(`/api/doctor/ticket-document/${encodeURIComponent(ticketId)}?userId=${user.id}`);
  }

  function downloadTicketHtml(ticketId: string) {
    const w = window.open(`/api/doctor/ticket-document/${encodeURIComponent(ticketId)}?userId=${user?.id}`, "_blank");
    if (w) w.addEventListener("load", () => window.setTimeout(() => w.print(), 400));
    else void downloadTicketHtmlFile(ticketId);
  }

  async function downloadTicketHtmlFile(ticketId: string) {
    if (!user?.id) return;
    const url = `/api/doctor/ticket-document/${encodeURIComponent(ticketId)}?userId=${user.id}`;
    try {
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Unable to download ticket");
      const html = await res.text();
      const blob = new Blob([html], { type: "text/html;charset=utf-8" });
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objUrl;
      a.download = `VGMF-Ticket-${ticketId}.html`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objUrl);
      showToast("ok", `Downloaded ticket ${ticketId}`);
    } catch {
      window.open(url, "_blank", "noopener");
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!user?.id) return;
    setSavingProfile(true);
    try {
      const fields: Record<string, string> = { userId: String(user.id), user_id: String(user.id), ...profileForm, experience_years: profileForm.experience_years ? String(Number(profileForm.experience_years)) : "0" };
      let body: BodyInit;
      const headers: Record<string, string> = {};
      if (photoFile) {
        const form = new FormData();
        Object.entries(fields).forEach(([k, v]) => form.append(k, v));
        form.append("profilePhoto", photoFile);
        body = form;
      } else {
        headers["Content-Type"] = "application/json";
        body = JSON.stringify({ ...fields, experience_years: Number(fields.experience_years) });
      }
      const res = await fetch("/api/doctor/profile", { method: "POST", headers, credentials: "include", body });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "Failed to update profile");
      showToast("ok", "Profile updated successfully.");
      setPhotoFile(null);
      loadPortalData(user.id);
    } catch (err: any) {
      showToast("err", err.message || "Could not save profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleCreateSupportTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!user?.id || !newTicket.subject.trim()) return;
    setCreatingTicket(true);
    try {
      const res = await fetch("/api/support-ticket/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          userId: user.id,
          user_id: user.id,
          ...newTicket,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "Could not create ticket");
      setNewTicket({ category: "general", subject: "", description: "", priority: "normal" });
      showToast("ok", "Support ticket created.");
      loadPortalData(user.id);
    } catch (err: any) {
      showToast("err", err.message || "Failed to create support ticket.");
    } finally {
      setCreatingTicket(false);
    }
  }

  async function openSupportThread(ticketId: number) {
    const data = await safeJson(`/api/support-ticket/${ticketId}`, null);
    if (data) setSelectedSupportTicket(data);
  }

  async function handleReplySupport(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedSupportTicket || !replyText.trim() || !user?.id) return;
    const tid = selectedSupportTicket.id || selectedSupportTicket.ticket?.id;
    setSendingReply(true);
    try {
      const res = await fetch(`/api/support-ticket/${tid}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ userId: user.id, sender_type: "doctor", message: replyText.trim() }),
      });
      if (!res.ok) throw new Error("Failed to send reply");
      setReplyText("");
      openSupportThread(tid);
      showToast("ok", "Reply sent.");
    } catch (err: any) {
      showToast("err", err.message || "Could not send reply.");
    } finally {
      setSendingReply(false);
    }
  }

  useEffect(() => {
    if (!user?.id) return;
    safeJson("/api/public/feedback-form", null).then((cfg: any) => {
      if (!cfg || !Array.isArray(cfg.fields)) return;
      setFeedbackCfg(cfg);
      const init: Record<string, any> = {};
      cfg.fields.forEach((f: any) => (init[f.id] = f.type === "checkbox" ? Boolean(f.defaultChecked) : ""));
      setFeedbackAnswers(init);
    });
    safeJson(`/api/doctor/supplemental-payments?userId=${encodeURIComponent(String(user.id))}`, []).then((rows: any) =>
      setSupplementalPayments(Array.isArray(rows) ? rows : [])
    );
  }, [user]);

  async function handleSubmitFeedback(e: React.FormEvent) {
    e.preventDefault();
    if (!user?.id || !feedbackForm.seminarId) return;
    setSubmittingFeedback(true);
    try {
      const res = await fetch("/api/feedback/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(
          feedbackCfg
            ? {
                userId: user.id,
                seminarId: Number(feedbackForm.seminarId),
                registrationId:
                  Number(feedbackSeminars.find((x: any) => String(x.id) === String(feedbackForm.seminarId))?.registration_id) || null,
                answers: feedbackAnswers,
              }
            : {
                userId: user.id,
                seminarId: Number(feedbackForm.seminarId),
                rating: Number(feedbackForm.rating),
                comments: feedbackForm.comments,
                responses: { overall_rating: Number(feedbackForm.rating), comments: feedbackForm.comments },
              }
        ),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "Failed to submit feedback");
      setFeedbackForm({ seminarId: "", rating: "5", comments: "" });
      if (feedbackCfg) {
        const reset: Record<string, any> = {};
        feedbackCfg.fields.forEach((f: any) => (reset[f.id] = f.type === "checkbox" ? Boolean(f.defaultChecked) : ""));
        setFeedbackAnswers(reset);
      }
      showToast("ok", "Thank you! Your seminar feedback was submitted.");
      loadPortalData(user.id);
    } catch (err: any) {
      showToast("err", err.message || "Could not submit feedback.");
    } finally {
      setSubmittingFeedback(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (!user?.id) return;
    if (pwdForm.newPassword.length < 6) {
      showToast("err", "New password must be at least 6 characters.");
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      showToast("err", "New passwords do not match.");
      return;
    }
    setSavingPwd(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          userId: user.id,
          currentPassword: pwdForm.currentPassword,
          newPassword: pwdForm.newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "Failed to update password");
      setPwdForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      showToast("ok", "Password changed successfully.");
    } catch (err: any) {
      showToast("err", err.message || "Could not change password.");
    } finally {
      setSavingPwd(false);
    }
  }

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-burgundy" /> Checking your Doctor session...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 py-16 text-center">
        <div className="max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <img src="/api/branding/logo/file" alt="VGMF Logo" className="mx-auto h-16 w-16 rounded-2xl border border-slate-200 bg-white object-contain p-1.5 shadow-xs" />
          <h1 className="mt-4 font-serif text-2xl font-bold text-ink">Doctor Portal Sign In</h1>
          <p className="mt-2 text-sm text-slate-600">
            Sign in to access your QR e-Tickets, Certificates, Seminar Registrations, Case Presentations, Videos, and Support Desk.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <a
              href="/api/auth/google?subPortal=doctor&returnTo=%2Fdoctor"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-burgundy px-5 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-burgundy-dark"
            >
              Continue with Google / VGMF SSO
            </a>
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-ink transition hover:border-burgundy hover:text-burgundy"
            >
              Sign In with Email / Portal ID
            </Link>
            <Link href="/" className="mt-2 text-xs font-semibold text-slate-500 hover:text-burgundy">
              ← Back to Seminar Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const fullName =
    [user.first_name, user.middle_name, user.last_name].filter(Boolean).join(" ") ||
    user.name ||
    user.email ||
    "Doctor";
  const tabKey = (id: string) =>
    id.startsWith("video-") ? "tab-videos" : id === "transactions" ? "tab-payments" : `tab-${id}`;
  const visibleNav = allowedTabs ? NAV_ITEMS.filter((n) => n.id === "dashboard" || allowedTabs.has(tabKey(n.id))) : NAV_ITEMS;
  const activeNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {registerSeminar && user && getSeminarRegistrationState(registerSeminar).open && (
        <DoctorSeminarRegistration
          seminar={registerSeminar}
          user={user}
          onClose={() => setRegisterSeminar(null)}
          onSubmitted={(r) => {
            setRegisterSeminar(null);
            showToast(
              "ok",
              r.waitlisted
                ? `You are on the waiting list (application ${r.applicationNo}). We will email you if a seat opens.`
                : `Application ${r.applicationNo || ""} submitted. Complete payment below to confirm your seat.`
            );
            loadPortalData(Number(user.id));
            switchTab("applications");
          }}
        />
      )}
      {payQr && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm" onClick={() => setPayQr(null)}>
          <div className="w-full max-w-sm rounded-3xl border border-[#E4D8C4] bg-white p-6 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-serif text-xl font-bold text-ink">Scan to pay{payQr.amount ? ` ₹${payQr.amount}` : ""}</h3>
            <img src={payQr.url} alt="Payment QR" className="mx-auto mt-4 w-56 rounded-xl border border-[#E4D8C4] bg-white p-2" />
            <p className="mt-3 text-xs text-[#5C5648]">{payQr.message}</p>
            <button
              type="button"
              onClick={() => {
                setPayQr(null);
                if (user?.id) loadPortalData(Number(user.id));
              }}
              className="mt-4 rounded-full bg-burgundy px-6 py-2.5 text-sm font-bold text-white"
            >
              I have paid
            </button>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed right-4 top-4 z-50 rounded-xl px-4 py-3 text-xs font-bold shadow-lg ${
            toast.type === "ok" ? "bg-emerald-600 text-white" : "bg-red-600 text-white"
          }`}
        >
          {toast.msg}
        </div>
      )}

      <div className="flex min-h-screen">
        {/* Desktop Collapsible Sidebar (Fresh Bright Light Theme, NO 'Overview' header, zero peeking text when collapsed) */}
        <aside
          className={`hidden shrink-0 flex-col border-r border-slate-200 bg-white transition-all duration-200 lg:flex ${
            collapsed ? "w-[70px]" : "w-[252px]"
          }`}
        >
          <div className="flex h-16 items-center justify-between border-b border-slate-100 px-3">
            {!collapsed && (
              <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
                <img src="/api/branding/logo/file" alt="VGMF Logo" className="h-9 w-9 shrink-0 rounded-xl border border-slate-200 bg-white object-contain p-0.5" />
                <div className="min-w-0">
                  <p className="truncate font-serif text-sm font-bold text-ink">VGMF Seminar</p>
                  <p className="truncate text-[10px] font-bold uppercase tracking-wider text-gold">Doctor Portal</p>
                </div>
              </Link>
            )}
            <button
              type="button"
              onClick={() => setCollapsed(!collapsed)}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="mx-auto inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-burgundy"
            >
              {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>
          </div>

          <nav className="flex-1 space-y-0.5 overflow-y-auto p-2">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const badgeVal = item.badgeKey ? badges[item.badgeKey] : 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => switchTab(item.id)}
                  title={item.label}
                  className={`flex w-full items-center rounded-xl px-2.5 py-2.5 text-left text-[13px] font-semibold transition ${
                    collapsed ? "justify-center" : "justify-between gap-2.5"
                  } ${
                    isActive
                      ? "bg-burgundy text-white shadow-xs"
                      : "text-slate-700 hover:bg-slate-100 hover:text-ink"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="h-4 w-4 shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!collapsed && badgeVal > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        isActive ? "bg-white/20 text-white" : "bg-burgundy/10 text-burgundy"
                      }`}
                    >
                      {badgeVal}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="border-t border-slate-100 p-2">
            <a
              href="/doctor-classic"
              title="Open Classic Full Portal"
              className={`flex w-full items-center rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 ${
                collapsed ? "justify-center" : "gap-2"
              }`}
            >
              <ExternalLink className="h-4 w-4 shrink-0" />
              {!collapsed && <span className="truncate">Classic Full Mode</span>}
            </a>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              className={`mt-1 flex w-full items-center rounded-xl px-2.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 ${
                collapsed ? "justify-center" : "gap-2"
              }`}
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Sign Out</span>}
            </button>
          </div>
        </aside>

        {/* Mobile Menu Sheet */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-[60] flex lg:hidden">
            <div className="fixed inset-0 bg-[#0B1F3A]/45 backdrop-blur-[2px]" onClick={() => setMobileMenuOpen(false)} />
            <div className="relative z-10 flex h-full w-[22rem] max-w-[90vw] flex-col bg-white shadow-2xl">
              <div className="border-b border-border bg-white px-4 pb-4 pt-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <img src="/api/branding/logo/file" alt="VGMF Logo" className="h-9 w-9 rounded-xl border border-border bg-white object-contain p-0.5" />
                    <div>
                      <p className="font-serif text-base font-bold leading-tight text-ink">Doctor Portal</p>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gold">VGMF National Seminar</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close menu"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-white text-ink"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                {user && (
                  <div className="mt-3 rounded-2xl border border-border bg-white px-3.5 py-2.5">
                    <p className="truncate text-sm font-bold text-ink">
                      Dr. {[user.first_name, user.last_name].filter(Boolean).join(" ") || "Doctor"}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">{user.user_id_string || user.email || ""}</p>
                  </div>
                )}
              </div>
              <nav className="flex-1 space-y-4 overflow-y-auto px-3.5 py-4">
                {NAV_GROUPS.map((group) => {
                  const items = group.ids
                    .map((id) => visibleNav.find((n) => n.id === id))
                    .filter(Boolean) as NavItem[];
                  if (!items.length) return null;
                  return (
                    <div key={group.title}>
                      <p className="mb-2 px-1 text-[11px] font-extrabold uppercase tracking-[0.12em] text-gold">{group.title}</p>
                      <div className="grid grid-cols-2 gap-2">
                        {items.map((item) => {
                          const Icon = item.icon;
                          const isActive = activeTab === item.id;
                          const badgeVal = item.badgeKey ? badges[item.badgeKey] : 0;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => switchTab(item.id)}
                              className={`relative flex min-h-[64px] flex-col items-start justify-between gap-1.5 rounded-2xl border px-3 py-2.5 text-left text-[13px] font-semibold leading-tight transition ${
                                isActive
                                  ? "border-burgundy bg-burgundy text-white shadow-sm"
                                  : "border-border bg-white text-ink active:bg-[#F7F3EA]"
                              }`}
                            >
                              <Icon className={`h-[18px] w-[18px] ${isActive ? "text-white" : "text-burgundy"}`} />
                              <span>{item.label}</span>
                              {badgeVal > 0 && (
                                <span className={`absolute right-2 top-2 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${isActive ? "bg-white/25 text-white" : "bg-burgundy/10 text-burgundy"}`}>
                                  {badgeVal}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </nav>
              <div className="border-t border-border bg-white p-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 py-2.5 text-sm font-bold text-red-700"
                >
                  <LogOut className="h-4 w-4" /> Sign Out
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex min-w-0 flex-1 flex-col pb-28 lg:pb-8">
          {/* Compact NON-STICKY Top Header */}
          <header className="border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-700 lg:hidden"
                  aria-label="Open menu"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <div>
                  <h1 className="font-serif text-lg font-bold text-ink sm:text-xl">{activeNav.label}</h1>
                  <p className="text-xs text-slate-500">
                    Dr. {fullName} {user.user_id_string ? `· ID: ${user.user_id_string}` : `· #${user.id}`}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => switchTab("ticket")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-burgundy/10 px-3.5 py-1.5 text-xs font-bold text-burgundy transition hover:bg-burgundy hover:text-white"
                >
                  <Ticket className="h-3.5 w-3.5" /> My Tickets ({allTickets.length})
                </button>
                <button
                  type="button"
                  onClick={() => loadPortalData(user.id)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:border-burgundy hover:text-burgundy"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
                </button>
                <Link
                  href="/"
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:border-burgundy hover:text-burgundy"
                >
                  <Home className="h-3.5 w-3.5" /> Site
                </Link>
                <button
                  type="button"
                  id="header-logout-btn"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-bold text-red-700 transition hover:bg-red-600 hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" /> Sign Out
                </button>
              </div>
            </div>
          </header>

          {/* Active Tab Content */}
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
            {/* 1. DASHBOARD */}
            {activeTab === "dashboard" && (
              <div className="space-y-6">
                {/* Bright Welcome Banner */}
                <div className="flex flex-col justify-between gap-4 rounded-2xl border border-burgundy/15 bg-gradient-to-r from-[#EFF6FF] via-white to-[#FBF8F1] p-5 shadow-xs sm:flex-row sm:items-center">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-burgundy/10 px-2.5 py-0.5 text-[11px] font-bold text-burgundy">
                      <Sparkles className="h-3 w-3" /> VGMF Doctor Portal
                    </span>
                    <h2 className="mt-2 font-serif text-2xl font-bold text-ink">Welcome back, Dr. {fullName}</h2>
                    <p className="mt-1 text-xs text-slate-600">
                      Access your QR e-Tickets, download official PDF certificates, register for seminars, and track all orders from one place.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => switchTab("ticket")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-burgundy px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-burgundy-dark"
                    >
                      <QrCode className="h-4 w-4" /> View & Download Tickets
                    </button>
                    <button
                      type="button"
                      onClick={() => switchTab("certificate")}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-ink hover:border-burgundy hover:text-burgundy"
                    >
                      <Award className="h-4 w-4 text-burgundy" /> Certificates
                    </button>
                  </div>
                </div>

                {/* 8 KPI Cards */}
                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
                  {[
                    { label: "Registered Seminars", val: stats.registered_seminars ?? applications.length, tab: "applications" as TabId, color: "text-burgundy" },
                    { label: "Participant Tickets", val: stats.participant_tickets ?? allTickets.length, tab: "ticket" as TabId, color: "text-emerald-700" },
                    { label: "Checked-In Days", val: stats.checked_in_days ?? 0, tab: "certificate" as TabId, color: "text-burgundy" },
                    { label: "Certificates Issued", val: certificates.length + volCertificates.length, tab: "certificate" as TabId, color: "text-amber-700" },
                    { label: "Orders & Payments", val: orders.length, tab: "orders" as TabId, color: "text-slate-800" },
                    { label: "Case Presentations", val: stats.case_presentations ?? caseApps.length, tab: "case-track" as TabId, color: "text-purple-700" },
                    { label: "Support Tickets", val: stats.support_tickets ?? supportTickets.length, tab: "support" as TabId, color: "text-rose-700" },
                  ].map((kpi) => (
                    <button
                      key={kpi.label}
                      type="button"
                      onClick={() => switchTab(kpi.tab)}
                      className="rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:border-burgundy/40 hover:shadow-sm"
                    >
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{kpi.label}</p>
                      <p className={`mt-1.5 font-serif text-3xl font-bold ${kpi.color}`}>{kpi.val}</p>
                    </button>
                  ))}
                </div>

                {/* Quick Tickets & Quick Modules */}
                <div className="grid gap-6 lg:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <h3 className="font-serif text-lg font-bold text-ink">Your Active e-Tickets</h3>
                      <button type="button" onClick={() => switchTab("ticket")} className="text-xs font-bold text-burgundy hover:underline">
                        View All →
                      </button>
                    </div>
                    {allTickets.length === 0 ? (
                      <p className="mt-4 text-sm text-slate-500">No e-tickets found yet. Register for a seminar to generate your QR pass.</p>
                    ) : (
                      <div className="mt-4 space-y-3">
                        {allTickets.slice(0, 3).map((tk: any) => (
                          <div key={tk.ticket_id_string} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                            <div>
                              <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">{tk._kind}</span>
                              <p className="mt-1 font-mono text-sm font-bold text-ink">{tk.ticket_id_string}</p>
                              <p className="text-xs text-slate-500">{tk.seminar_title || "VGMF Seminar"}</p>
                            </div>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => openTicketPreview(tk.ticket_id_string, `${tk._kind} Ticket ${tk.ticket_id_string}`)}
                                className="rounded-lg bg-burgundy px-3 py-1.5 text-xs font-bold text-white hover:bg-burgundy-dark"
                              >
                                View
                              </button>
                              <button
                                type="button"
                                onClick={() => downloadTicketHtml(tk.ticket_id_string)}
                                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-ink hover:border-burgundy"
                              >
                                Download
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <h3 className="font-serif text-lg font-bold text-ink">Quick Portal Modules</h3>
                      <a href="/doctor-classic" className="text-xs font-bold text-slate-500 hover:text-burgundy">
                        Classic Mode ↗
                      </a>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                      {[
                        { id: "seminars" as TabId, label: "Register Seminar", icon: Calendar },
                        { id: "certificate" as TabId, label: "Certificates", icon: Award },
                        { id: "videos" as TabId, label: "Seminar Videos", icon: Video },
                        { id: "abstract" as TabId, label: "Case Submit", icon: FileText },
                        { id: "support" as TabId, label: "Support Desk", icon: LifeBuoy },
                      ].map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => switchTab(m.id)}
                          className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-center text-xs font-bold text-slate-700 transition hover:border-burgundy hover:bg-burgundy/5 hover:text-burgundy"
                        >
                          <m.icon className="h-4 w-4 text-burgundy" />
                          <span>{m.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {notices.length > 0 && (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
                    <div className="flex items-center gap-2 text-amber-900">
                      <Bell className="h-4 w-4" />
                      <h3 className="font-serif text-base font-bold">Portal Announcements</h3>
                    </div>
                    <ul className="mt-2 space-y-1.5 text-xs text-amber-900/90">
                      {notices.slice(0, 4).map((n: any, i: number) => (
                        <li key={i}>• <strong>{n.title}:</strong> {n.message || n.body}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* 2. PARTICIPANT & VOLUNTEER TICKETS (FULL QR + VIEW + PRINT + DOWNLOAD) */}
            {activeTab === "ticket" && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                  <div className="flex items-center gap-2.5 text-emerald-900">
                    <QrCode className="h-5 w-5 text-emerald-700" />
                    <p className="text-xs font-semibold sm:text-sm">
                      Present your QR e-Ticket at the seminar registration desk for instant check-in and certificate eligibility.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => loadPortalData(user.id)}
                    className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-emerald-800 shadow-xs"
                  >
                    Refresh Tickets
                  </button>
                </div>

                {allTickets.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
                    <Ticket className="mx-auto h-10 w-10 text-slate-300" />
                    <h3 className="mt-3 font-serif text-lg font-bold text-ink">No e-Tickets Generated Yet</h3>
                    <p className="mt-1 text-sm text-slate-500">Once your seminar registration is confirmed, your QR e-Ticket will appear here.</p>
                    <button
                      type="button"
                      onClick={() => switchTab("seminars")}
                      className="mt-4 rounded-xl bg-burgundy px-5 py-2.5 text-xs font-bold text-white"
                    >
                      Browse Available Seminars
                    </button>
                  </div>
                ) : (
                  <div className="grid gap-5 md:grid-cols-2">
                    {allTickets.map((tk: any) => {
                      const tid = tk.ticket_id_string;
                      const expired = isTicketExpiredOrInvalid(tk);
                      const qrPayload = tk.qr_code_data || tid;
                      const qrImgUrl = `/api/qrcode/${encodeURIComponent(qrPayload)}`;
                      const docUrl = `/api/doctor/ticket-document/${encodeURIComponent(tid)}?userId=${user.id}`;
                      return (
                        <div key={tid} className="overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-md shadow-[#0F294D]/5 transition hover:border-burgundy/40">
                          {/* Executive Navy Boarding-Pass Header */}
                          <div className="flex items-start justify-between gap-3 bg-gradient-to-r from-[#091B36] via-[#0F294D] to-[#163A6B] px-5 py-4 text-white">
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src="/api/branding/logo/file"
                                alt="VGMF"
                                className="h-10 w-10 shrink-0 rounded-xl border border-white/20 bg-white object-contain p-0.5"
                              />
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-blue-100">
                                    {tk._kind} Pass
                                  </span>
                                  {tk.day_title && (
                                    <span className="rounded-full bg-blue-500/30 px-2.5 py-0.5 text-[10px] font-bold text-white">
                                      {tk.day_title}
                                    </span>
                                  )}
                                </div>
                                <h3 className="mt-1 truncate font-serif text-lg font-bold text-white">
                                  {tk.seminar_title || tk.title || seminars.find((s: any) => Number(s.id) === Number(tk.seminar_id))?.title || "VGMF National Seminar"}
                                </h3>
                              </div>
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                                expired
                                  ? "bg-red-500/20 text-red-100 ring-1 ring-red-300/40"
                                  : "bg-emerald-400/20 text-emerald-100 ring-1 ring-emerald-300/40"
                              }`}
                            >
                              {expired ? "Expired" : tk.status || "Valid Pass"}
                            </span>
                          </div>

                          {/* Perforated Boarding-Pass Body */}
                          <div className="relative flex flex-col items-center gap-5 p-5 sm:flex-row">
                            <div className="min-w-0 flex-1 space-y-3 text-xs w-full">
                              <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-100 bg-[#F8FAFC] p-3.5">
                                <div>
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Pass / Ticket ID</p>
                                  <p className="mt-0.5 font-mono text-sm font-extrabold text-[#0F294D] break-all">{tid}</p>
                                </div>
                                <div>
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Delegate</p>
                                  <p className="mt-0.5 font-bold text-ink truncate">{tk.holder_name || `Dr. ${fullName}`}</p>
                                </div>
                                {tk.application_no && (
                                  <div>
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Application #</p>
                                    <p className="mt-0.5 font-mono font-semibold text-slate-700">{tk.application_no}</p>
                                  </div>
                                )}
                                <div>
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Gate Status</p>
                                  <p className="mt-0.5 font-bold text-emerald-700">
                                    {tk.is_scanned || Number(tk.scan_count || 0) > 0 ? "✓ Checked In" : expired ? "Closed" : "Ready for Scan"}
                                  </p>
                                </div>
                              </div>
                              {expired && (
                                <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-700">
                                  This pass has expired{tk.ticket_expires_label ? ` (${tk.ticket_expires_label})` : ""}. QR gate entry is disabled.
                                </p>
                              )}
                            </div>

                            {expired ? (
                              <div className="flex h-32 w-32 shrink-0 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-red-200 bg-red-50/70 p-3 text-center">
                                <X className="h-7 w-7 text-red-500" />
                                <p className="mt-1 text-[11px] font-bold text-red-700">QR Disabled</p>
                                <p className="text-[10px] text-red-600">Pass expired</p>
                              </div>
                            ) : (
                              <div className="shrink-0 rounded-2xl border-2 border-[#0F294D]/15 bg-white p-2.5 text-center shadow-xs">
                                <img
                                  src={qrImgUrl}
                                  alt={`QR Code for ${tid}`}
                                  className="h-28 w-28 object-contain"
                                />
                                <p className="mt-1 text-[9px] font-bold uppercase tracking-widest text-[#0F294D]">Gate QR Pass</p>
                              </div>
                            )}
                          </div>

                          {/* Perforated Footer Action Bar */}
                          <div className="relative flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-slate-200 bg-[#F8FAFC] px-5 py-3">
                            <span className="pointer-events-none absolute -left-2.5 -top-2.5 h-5 w-5 rounded-full border border-slate-200 bg-[#F8FAFC]" />
                            <span className="pointer-events-none absolute -right-2.5 -top-2.5 h-5 w-5 rounded-full border border-slate-200 bg-[#F8FAFC]" />
                            {expired ? (
                              <span className="text-xs font-semibold text-slate-500">
                                Archived pass — gate check-in &amp; QR code disabled.
                              </span>
                            ) : (
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => openTicketPreview(tid, `${tk._kind} Pass — ${tid}`)}
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-burgundy px-3.5 py-2 text-xs font-bold text-white hover:bg-[#091B36]"
                                >
                                  <Ticket className="h-3.5 w-3.5" /> Preview Pass
                                </button>
                                <a
                                  href={`${docUrl}&format=pdf&download=1`}
                                  download={`VGMF-Pass-${tid}.pdf`}
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#D1E7E0] bg-[#ECFDF5] px-3.5 py-2 text-xs font-bold text-[#0F294D] hover:bg-burgundy hover:text-white"
                                >
                                  <Download className="h-3.5 w-3.5" /> Download PDF
                                </a>
                                <a
                                  href={qrImgUrl}
                                  download={`QR-${tid}.png`}
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:border-[#0F294D] hover:text-[#0F294D]"
                                >
                                  <QrCode className="h-3.5 w-3.5" /> Save QR
                                </a>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 3. CERTIFICATES (TRACKING + PARTICIPANT + VOLUNTEER + PDF DOWNLOAD) */}
            {activeTab === "certificate" && (
              <div className="space-y-6">
                {/* Tracking Progress */}
                {certTracking.length > 0 && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                    <h3 className="font-serif text-lg font-bold text-ink">Certificate Eligibility &amp; Issuance Tracker</h3>
                    <p className="mt-0.5 text-xs text-slate-500">Live progress for each seminar registration toward certificate release.</p>
                    <div className="mt-4 space-y-4">
                      {certTracking.map((tr: any, idx: number) => {
                        const statusLabel = String(tr.regStatus || "tracked").replace(/_/g, " ");
                        const isIssued = String(tr.regStatus || "").toLowerCase() === "certificate_issued" || Boolean(tr.certificateIssued || tr.issued);
                        const matchedCert = certificates.find((ct: any) => Number(ct.registration_id) === Number(tr.registrationId) || Number(ct.seminar_id) === Number(tr.seminarId));
                        const stages = [
                          { label: "Registered", detail: `App #${tr.applicationNo || "—"}`, done: true },
                          { label: "Payment / Confirmed", detail: tr.paid ? "Confirmed" : "Pending", done: Boolean(tr.paid) },
                          { label: "Gate Attendance", detail: `${tr.scanCount || 0} / ${tr.scansRequired || 1} scans`, done: Boolean(tr.checkinComplete) },
                          { label: "Certificate Issued", detail: isIssued || matchedCert ? "Ready to download" : "Awaiting release", done: Boolean(isIssued || matchedCert) },
                        ];
                        const doneCount = stages.filter((s) => s.done).length;
                        const pct = Math.round((doneCount / stages.length) * 100);
                        return (
                          <div key={idx} className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="font-serif text-base font-bold text-ink">{tr.seminarTitle}</p>
                                <p className="text-xs text-slate-500">App #{tr.applicationNo} · Ticket {tr.ticketId}</p>
                              </div>
                              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold capitalize text-emerald-800">
                                {statusLabel} ({pct}%)
                              </span>
                            </div>

                            <div className="rounded-xl border border-slate-200 bg-white p-4">
                              <TrackingPipeline steps={stages} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Issued Certificates */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <h3 className="font-serif text-lg font-bold text-ink">
                    Issued Certificates ({certificates.length + volCertificates.length})
                  </h3>
                  {(() => {
                    const years = Array.from(new Set([...certificates, ...volCertificates].map(certYearOf).filter((y): y is number => Boolean(y)))).sort((a, b) => b - a);
                    if (years.length < 2) return null;
                    return (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {[null, ...years].map((y) => (
                          <button key={String(y)} type="button" onClick={() => setCertYear(y)} className={`rounded-full border px-3 py-1 text-xs font-bold ${certYear === y ? "border-burgundy bg-burgundy text-white" : "border-slate-200 bg-white text-slate-700"}`}>
                            {y ?? "All years"}
                          </button>
                        ))}
                      </div>
                    );
                  })()}
                  {certificates.length + volCertificates.length === 0 ? (
                    <p className="mt-4 text-sm text-slate-500">No certificates issued yet.</p>
                  ) : (
                    <div className="mt-4 grid gap-4 md:grid-cols-2">
                      {[
                        ...certificates.map((c) => ({ ...c, _type: "Participant", _q: `uc=${c.id}&uid=${user.id}` })),
                        ...volCertificates.map((c) => ({ ...c, _type: "Volunteer", _q: `vc=${c.id}&uid=${user.id}` })),
                      ].filter((cert: any) => certYear === null || certYearOf(cert) === certYear).map((cert: any) => (
                        <div key={`${cert._type}-${cert.id}`} className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="rounded-full bg-burgundy/10 px-2.5 py-0.5 text-[10px] font-bold uppercase text-burgundy">
                                {cert._type} Certificate
                              </span>
                              <h4 className="mt-2 font-serif text-lg font-bold text-ink">
                                {cert.display_name || fullName}
                              </h4>
                              <p className="text-xs text-slate-600">{cert.seminar_title || `Seminar #${cert.seminar_id}`}</p>
                              {cert.certificate_id_string && (
                                <p className="mt-1 font-mono text-xs font-bold text-slate-700">
                                  Cert ID: {cert.certificate_id_string}
                                </p>
                              )}
                            </div>
                            <Award className="h-8 w-8 shrink-0 text-gold" />
                          </div>

                          <div className="mt-4 flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={loadingCertPreview}
                              onClick={() => previewCertificatePdf(`/certificate/download.pdf?${cert._q}`, `${cert._type} Certificate — ${cert.display_name || fullName}`)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-burgundy px-3.5 py-2 text-xs font-bold text-white hover:bg-burgundy-dark disabled:opacity-50"
                            >
                              {loadingCertPreview ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Award className="h-3.5 w-3.5" />}
                              Preview Certificate
                            </button>
                            <button
                              type="button"
                              onClick={() => window.open(`/certificate/download.pdf?${cert._q}`, "_blank")}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-burgundy"
                            >
                              Print / PDF
                            </button>
                            <a
                              href={`/certificate/download.pdf?${cert._q}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-ink hover:border-burgundy hover:text-burgundy"
                            >
                              <ExternalLink className="h-3.5 w-3.5" /> Open Full PDF
                            </a>
                            <a
                              href={`/certificate/download.pdf?${cert._q}`}
                              download={`VGMF-${cert._type}-Certificate-${cert.certificate_id_string || cert.id}.pdf`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-ink hover:border-burgundy hover:text-burgundy"
                            >
                              <Download className="h-3.5 w-3.5" /> Download PDF
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 4. AVAILABLE SEMINARS */}
            {activeTab === "seminars" && (
              <div className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  {seminars.map((sem: any) => {
                    const regState = getSeminarRegistrationState(sem);
                    const fee = sem.price ?? sem.registration_fee ?? sem.fee ?? 0;
                    const matchedApp = applications.find((a: any) => Number(a.seminar_id) === Number(sem.id));
                    const alreadyApplied = Boolean(matchedApp);
                    const elig = eligibilityMap[Number(sem.id)];
                    const eligPolicy = elig?.policy || null;
                    const isRestricted = Boolean(eligPolicy && eligPolicy.allowPublic === false);
                    const audienceBadge = isRestricted
                      ? (eligPolicy.allowCheckedIn && eligPolicy.allowPaidNotAttended
                          ? "Restricted · Paid & Checked-In Participants"
                          : eligPolicy.allowCheckedIn
                            ? "Exclusive · Checked-In Delegates"
                            : eligPolicy.allowPaidNotAttended
                              ? "Exclusive · Paid (Did Not Attend)"
                              : "Invite Only")
                      : null;
                    return (
                      <div key={sem.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${regState.open ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                            {regState.label}
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {audienceBadge && (
                              <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                                {audienceBadge}
                              </span>
                            )}
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                              {sem.event_category || "National Seminar"}
                            </span>
                          </div>
                        </div>
                        <h3 className="mt-2.5 font-serif text-xl font-bold text-ink">{sem.title}</h3>
                        {sem.description && <p className="mt-1.5 text-xs text-slate-600">{sem.description}</p>}
                        {sem.schedule_label && <p className="mt-1.5 text-xs font-medium text-[#0D5C4D]">{sem.schedule_label}</p>}
                        <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                          <div><strong>Event Date:</strong> {formatSeminarDate(sem.event_date)}</div>
                          <div><strong>Reg. Ends:</strong> {formatSeminarDate(sem.registration_end)}</div>
                          <div><strong>Fee:</strong> {fee > 0 ? `₹${Number(fee).toLocaleString("en-IN")}` : "Free"}</div>
                          {(sem.venue_label || sem.location_text) ? <div><strong>Venue:</strong> {sem.venue_label || sem.location_text}</div> : null}
                        </div>
                        <div className="mt-4 flex flex-wrap items-center gap-2">
                          {alreadyApplied ? (
                            <>
                            <button
                              type="button"
                              onClick={() => switchTab("applications")}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-burgundy px-4 py-2 text-xs font-bold text-white"
                            >
                              ✓ Already Registered · View Application
                            </button>
                            {matchedApp && (
                              <a
                                href={`/api/doctor/applications/${matchedApp.id}/form-export?userId=${user.id}&format=pdf`}
                                download={`VGMF-Registration-Form-${matchedApp.application_no || matchedApp.id}.pdf`}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1E7E0] bg-[#ECFDF5] px-3.5 py-2 text-xs font-bold text-burgundy hover:bg-burgundy hover:text-white"
                              >
                                <Download className="h-3.5 w-3.5" /> Registration Form PDF
                              </a>
                            )}
                            </>
                          ) : regState.open ? (
                            elig && elig.eligible === false ? (
                              <div className="w-full rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                                <p className="font-bold">🔒 Restricted Registration</p>
                                <p className="mt-0.5 text-[11px] leading-relaxed">{elig.reason || "This event is restricted to eligible past seminar participants."}</p>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setRegisterSeminar(sem)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-burgundy px-4 py-2 text-xs font-bold text-white hover:bg-burgundy-dark"
                              >
                                Register Now
                              </button>
                            )
                          ) : (
                            <span className="inline-flex items-center rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700">
                              Registrations Closed
                            </span>
                          )}
                          <button type="button" onClick={() => switchTab("ticket")} className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-ink hover:border-burgundy">
                            My Tickets
                          </button>
                          <button type="button" onClick={() => switchTab("certificate")} className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-ink hover:border-burgundy">
                            Certificates
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 5. TRACK SEMINAR APPLICATIONS */}
            {activeTab === "applications" && (
              <div className="space-y-5">
                <div>
                  <h3 className="font-serif text-xl font-bold text-ink">Track My Seminar Applications ({applications.length})</h3>
                  <p className="text-xs text-slate-500">Full timeline with order reference, gate check-in timestamps, and certificate status.</p>
                </div>
                {applications.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                    No seminar applications submitted yet.
                  </div>
                ) : (
                  <div className="space-y-5">
                    {applications.map((app: any) => {
                      let fd: any = {};
                      try { fd = typeof app.form_data === "string" ? JSON.parse(app.form_data) : app.form_data || {}; } catch {}
                      const st = String(app.status || "submitted").toLowerCase();
                      const trackRow = certTracking.find((t: any) => Number(t.registrationId) === Number(app.id));
                      const matchedOrder = orders.find((o: any) => Number(o.registration_id) === Number(app.id) || String(o.application_no) === String(app.application_no));
                      const matchedTicket = tickets.find((t: any) => String(t.application_no) === String(app.application_no) || Number(t.seminar_id) === Number(app.seminar_id));
                      const matchedCert = certificates.find((ct: any) => Number(ct.registration_id) === Number(app.id) || Number(ct.seminar_id) === Number(app.seminar_id));

                      const stepConfirmed = Boolean(trackRow?.paid || matchedOrder?.status === "success" || ["paid", "confirmed", "approved", "checked_in", "certificate_issued"].includes(st));
                      const stepCheckedIn = Boolean(trackRow?.checkinComplete || matchedTicket?.is_scanned || ["checked_in", "certificate_issued"].includes(st));
                      const stepCert = Boolean(st === "certificate_issued" || matchedCert);

                      const timeline = [
                        {
                          title: "Application Submitted",
                          done: true,
                          detail: `App #${app.application_no || app.id} · ${[fd.fname, fd.mname, fd.lname].filter(Boolean).join(" ") || fullName}${fd.city ? ` · ${fd.city}` : ""}`,
                          time: app.created_at ? formatSeminarDate(app.created_at) : matchedOrder?.payment_date ? formatSeminarDate(matchedOrder.payment_date) : "Recorded",
                        },
                        {
                          title: "Registration & Payment Confirmed",
                          done: stepConfirmed,
                          detail: matchedOrder
                            ? `Order ${matchedOrder.order_id_string} · ₹${Number(matchedOrder.amount || 0).toLocaleString("en-IN")} via ${String(matchedOrder.payment_gateway || "online").replace(/_/g, " ")}`
                            : stepConfirmed
                              ? "Registration confirmed"
                              : "Awaiting payment / confirmation",
                          time: matchedOrder?.payment_date ? formatSeminarDate(matchedOrder.payment_date) : stepConfirmed ? "Confirmed" : "Pending",
                        },
                        {
                          title: "Venue Gate Check-In & Attendance",
                          done: stepCheckedIn,
                          detail: `Ticket ${trackRow?.ticketId || matchedTicket?.ticket_id_string || "—"} · Scans verified: ${trackRow?.scanCount ?? matchedTicket?.scan_count ?? 0} / ${trackRow?.scansRequired ?? 1}`,
                          time: matchedTicket?.scan_time || matchedCert?.scan_time ? formatSeminarDate(matchedTicket?.scan_time || matchedCert?.scan_time) : stepCheckedIn ? "Verified" : "Pending check-in",
                        },
                        {
                          title: "Official Certificate Issued",
                          done: stepCert,
                          detail: matchedCert
                            ? `Issued to ${matchedCert.display_name || fullName}${matchedCert.certificate_id_string ? ` · Cert ID ${matchedCert.certificate_id_string}` : ""}`
                            : "Available once check-in & approval are complete",
                          time: matchedCert?.created_at
                            ? formatSeminarDate([matchedCert.created_at, matchedTicket?.scan_time || matchedCert?.scan_time].filter(Boolean).sort((a: any, b: any) => new Date(a).getTime() - new Date(b).getTime()).pop())
                            : stepCert ? "Issued" : "Pending",
                        },
                      ];

                      return (
                        <div key={app.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 bg-[#ECFDF5]/60 px-5 py-4">
                            <div>
                              <span className="font-mono text-xs font-bold text-burgundy">Application #{app.application_no || app.id}</span>
                              <h4 className="mt-0.5 font-serif text-xl font-bold text-ink">
                                {app.seminar_title || trackRow?.seminarTitle || `Seminar #${app.seminar_id}`}
                              </h4>
                              <p className="mt-1 text-xs text-slate-600">
                                {[fd.fname, fd.mname, fd.lname].filter(Boolean).join(" ") || fullName}
                                {fd.email ? ` · ${fd.email}` : ""}
                                {fd.phone ? ` · ${fd.phone}` : ""}
                              </p>
                            </div>
                            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold capitalize text-emerald-800">
                              {st.replace(/_/g, " ")}
                            </span>
                          </div>

                          {/* Connected Visual Tracking Pipeline */}
                          <div className="px-5 py-5">
                            <TrackingPipeline
                              steps={timeline.map((s) => ({
                                label: s.title,
                                detail: s.detail,
                                time: s.time,
                                done: s.done,
                              }))}
                            />
                          </div>

                          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3">
                            {!stepConfirmed &&
                              !["draft", "rejected", "cancelled", "waitlisted", "refunded", "withdrawn"].includes(st) &&
                              Number(app.payment_amount ?? app.seminar_price ?? 0) > 0 && (
                                <>
                                  <button
                                    type="button"
                                    disabled={payingRegId === Number(app.id)}
                                    onClick={() => payForApplication(app)}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-burgundy px-4 py-1.5 text-xs font-bold text-white hover:bg-burgundy-dark disabled:opacity-60"
                                  >
                                    {payingRegId === Number(app.id) ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CreditCard className="h-3.5 w-3.5" />}
                                    Pay ₹{Number(app.payment_amount ?? app.seminar_price ?? 0).toLocaleString("en-IN")}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      if (!user?.id || !window.confirm("Cancel the current payment attempt so you can try again?")) return;
                                      try {
                                        showToast("ok", await cancelPendingPayment(Number(app.id), Number(user.id)));
                                      } catch (e: any) {
                                        showToast("err", e.message);
                                      }
                                    }}
                                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 hover:border-burgundy"
                                  >
                                    Reset payment
                                  </button>
                                </>
                              )}
                            {app.whatsapp_group_url && stepConfirmed && (
                              <a
                                href={app.whatsapp_group_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-800"
                              >
                                Join seminar WhatsApp group
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => switchTab("ticket")}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-bold text-ink hover:border-burgundy"
                            >
                              <Ticket className="h-3.5 w-3.5 text-burgundy" /> View e-Ticket
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                previewCertificatePdf(
                                  `/api/doctor/applications/${app.id}/form-export?userId=${user.id}&format=pdf`,
                                  `Registration Form — #${app.application_no || app.id}`
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1E7E0] bg-[#ECFDF5] px-3.5 py-1.5 text-xs font-bold text-burgundy hover:bg-burgundy hover:text-white"
                            >
                              <FileText className="h-3.5 w-3.5" /> Preview Form
                            </button>
                            <a
                              href={`/api/doctor/applications/${app.id}/form-export?userId=${user.id}&format=pdf`}
                              download={`VGMF-Registration-Form-${app.application_no || app.id}.pdf`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-bold text-ink hover:border-burgundy"
                            >
                              <Download className="h-3.5 w-3.5 text-burgundy" /> Download Form PDF
                            </a>
                            {matchedCert && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => previewCertificatePdf(`/certificate/download.pdf?uc=${matchedCert.id}&uid=${user.id}`, `Participant Certificate — ${matchedCert.display_name || fullName}`)}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-burgundy px-3.5 py-1.5 text-xs font-bold text-white hover:bg-burgundy-dark"
                                >
                                  <Award className="h-3.5 w-3.5" /> Preview Certificate
                                </button>
                                <a
                                  href={`/certificate/download.pdf?uc=${matchedCert.id}&uid=${user.id}`}
                                  download={`VGMF-Certificate-${matchedCert.id}.pdf`}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-bold text-ink hover:border-burgundy"
                                >
                                  <Download className="h-3.5 w-3.5" /> Download PDF
                                </a>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 6. MY PROFILE */}
            {activeTab === "profile" && (
              <form onSubmit={handleSaveProfile} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="font-serif text-xl font-bold text-ink">Doctor Profile Details</h3>
                    <p className="text-xs text-slate-500">Keep your credentials updated for seminar registration prefill and certificates.</p>
                  </div>
                  {(photoPreview || profile?.profile_photo_url || profile?.profile_photo_path) && (
                    <img
                      src={photoPreview || profile.profile_photo_url || profile.profile_photo_path}
                      alt={fullName}
                      className="h-14 w-14 rounded-full border border-slate-200 object-cover"
                    />
                  )}
                </div>

                <div className="grid gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs text-slate-600 sm:grid-cols-3">
                  <p><strong className="block text-slate-800">Account created</strong>{accountInfo?.createdAt ? formatSeminarDate(accountInfo.createdAt) : "—"}</p>
                  <p><strong className="block text-slate-800">Activated</strong>{accountInfo?.activatedAt ? formatSeminarDate(accountInfo.activatedAt) : accountInfo?.pendingActivation ? "Pending email verification" : "—"}</p>
                  <p><strong className="block text-slate-800">Last login</strong>{accountInfo?.lastLoginAt ? formatSeminarDate(accountInfo.lastLoginAt) : "—"}</p>
                  <p className="sm:col-span-3"><strong className="text-slate-800">Account mobile:</strong> {(user as any)?.phone || (user as any)?.mobile || profile?.contact_number || "—"} · <strong className="text-slate-800">Email:</strong> {user?.email || "—"}</p>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600">Profile photo</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      setPhotoFile(file);
                      setPhotoPreview(file ? URL.createObjectURL(file) : "");
                    }}
                    className="mt-1 block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-burgundy file:px-3 file:py-2 file:text-xs file:font-bold file:text-white"
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {[
                    { key: "specialization", label: "Specialization" },
                    { key: "registration_no", label: "Medical / NCISM Registration No" },
                    { key: "qualifications", label: "Qualifications (BAMS / MD / PhD)" },
                    { key: "experience_years", label: "Experience (Years)" },
                    { key: "hospital_name", label: "Hospital / Clinic / College" },
                    { key: "contact_number", label: "Contact Number" },
                  ].map((f) => (
                    <div key={f.key}>
                      <label className="block text-xs font-bold text-slate-600">{f.label}</label>
                      <input
                        type="text"
                        value={(profileForm as any)[f.key]}
                        onChange={(e) => setProfileForm({ ...profileForm, [f.key]: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-ink outline-none focus:border-burgundy focus:bg-white"
                      />
                    </div>
                  ))}
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600">Short Bio / Clinical Focus</label>
                  <textarea
                    rows={3}
                    value={profileForm.bio}
                    onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-ink outline-none focus:border-burgundy focus:bg-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex items-center gap-2 rounded-xl bg-burgundy px-6 py-2.5 text-sm font-bold text-white hover:bg-burgundy-dark disabled:opacity-50"
                >
                  {savingProfile && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save Profile Changes
                </button>
              </form>
            )}

            {/* 7 & 8. CASE PRESENTATION & TRACK CASE APPLICATIONS */}
            {(activeTab === "abstract" || activeTab === "case-track") && (
              <DoctorCaseSubmissionModule
                userId={Number(user?.id || user?.user_id || 0)}
                casePrograms={casePrograms}
                caseApps={caseApps}
                activeTab={activeTab}
                onSubmitted={() => {
                  if (user) loadPortalData(Number(user.id || user.user_id || 0));
                }}
              />
            )}

            {/* 9. VOLUNTEER */}
            {activeTab === "volunteer" && (
              <div className="space-y-5">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <h3 className="font-serif text-lg font-bold text-ink">My Volunteer Assignments ({volunteers.length})</h3>
                  {volunteers.length === 0 ? (
                    <p className="mt-3 text-sm text-slate-500">No volunteer assignments found.</p>
                  ) : (
                    <div className="mt-4 grid gap-4 md:grid-cols-2">
                      {volunteers.map((v: any) => (
                        <div key={v.id} className="rounded-2xl border border-blue-100 bg-[#F8FAFC] p-4">
                          <div className="flex items-center justify-between">
                            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold capitalize text-emerald-800">
                              {v.status || "approved"}
                            </span>
                            <span className="font-mono text-xs font-bold text-burgundy">{v.volunteer_ticket_id_string}</span>
                          </div>
                          <p className="mt-2 font-serif text-base font-bold text-ink">
                            {v.seminar_title || seminars.find((s: any) => Number(s.id) === Number(v.seminar_id))?.title || `Seminar #${v.seminar_id}`}
                          </p>
                          {v.duties && <p className="mt-1 text-xs text-slate-600">Duties: {v.duties}</p>}
                          <div className="mt-3 flex items-center justify-between gap-2 border-t border-blue-100 pt-3">
                            <span className="text-[11px] font-medium text-slate-500">All Day 1 &amp; Day 2 volunteer passes are in My Tickets</span>
                            <button
                              type="button"
                              onClick={() => switchTab("ticket")}
                              className="inline-flex items-center gap-1 rounded-lg bg-burgundy px-3 py-1.5 text-xs font-bold text-white hover:bg-[#091B36]"
                            >
                              <Ticket className="h-3.5 w-3.5" /> Open My Tickets →
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 10. SEMINAR FEEDBACK */}
            {activeTab === "feedback" && (
              <form onSubmit={handleSubmitFeedback} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
                <h3 className="font-serif text-xl font-bold text-ink">Submit Seminar Feedback</h3>
                <p className="text-xs text-slate-500">Share your experience from seminars you attended.</p>
                <div>
                  <label className="block text-xs font-bold text-slate-600">Select Eligible Seminar</label>
                  <select
                    value={feedbackForm.seminarId}
                    onChange={(e) => setFeedbackForm({ ...feedbackForm, seminarId: e.target.value })}
                    required
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-ink"
                  >
                    <option value="">-- Choose a seminar --</option>
                    {feedbackSeminars.map((s: any) => (
                      <option key={s.id} value={s.id}>{s.title}</option>
                    ))}
                  </select>
                </div>
                {feedbackCfg ? (
                  feedbackCfg.fields.map((f: any) =>
                    f.type === "checkbox" ? (
                      <label key={f.id} className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                        <input
                          type="checkbox"
                          checked={Boolean(feedbackAnswers[f.id])}
                          onChange={(e) => setFeedbackAnswers({ ...feedbackAnswers, [f.id]: e.target.checked })}
                          className="h-4 w-4 accent-burgundy"
                        />
                        {f.label}
                      </label>
                    ) : (
                      <div key={f.id}>
                        <label className="block text-xs font-bold text-slate-600">
                          {f.label}
                          {f.required && <span className="text-burgundy"> *</span>}
                        </label>
                        {f.type === "rating" ? (
                          <select
                            value={feedbackAnswers[f.id] ?? ""}
                            required={Boolean(f.required)}
                            onChange={(e) => setFeedbackAnswers({ ...feedbackAnswers, [f.id]: e.target.value })}
                            className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-ink"
                          >
                            <option value="">—</option>
                            {Array.from({ length: (f.max || 5) - (f.min || 1) + 1 }, (_, k) => (f.max || 5) - k).map((n) => (
                              <option key={n} value={n}>
                                {"★".repeat(n)} ({n})
                              </option>
                            ))}
                          </select>
                        ) : f.type === "textarea" ? (
                          <textarea
                            rows={Math.max(3, f.rows || 2)}
                            required={Boolean(f.required)}
                            value={feedbackAnswers[f.id] ?? ""}
                            onChange={(e) => setFeedbackAnswers({ ...feedbackAnswers, [f.id]: e.target.value })}
                            className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-ink"
                          />
                        ) : (
                          <input
                            type="text"
                            required={Boolean(f.required)}
                            value={feedbackAnswers[f.id] ?? ""}
                            onChange={(e) => setFeedbackAnswers({ ...feedbackAnswers, [f.id]: e.target.value })}
                            className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-ink"
                          />
                        )}
                      </div>
                    )
                  )
                ) : (
                  <>
                <div>
                  <label className="block text-xs font-bold text-slate-600">Overall Rating (1 to 5)</label>
                  <select
                    value={feedbackForm.rating}
                    onChange={(e) => setFeedbackForm({ ...feedbackForm, rating: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-ink"
                  >
                    <option value="5">★★★★★ (5 - Excellent)</option>
                    <option value="4">★★★★☆ (4 - Very Good)</option>
                    <option value="3">★★★☆☆ (3 - Good)</option>
                    <option value="2">★★☆☆☆ (2 - Fair)</option>
                    <option value="1">★☆☆☆☆ (1 - Needs Improvement)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600">Comments & Suggestions</label>
                  <textarea
                    rows={4}
                    required
                    value={feedbackForm.comments}
                    onChange={(e) => setFeedbackForm({ ...feedbackForm, comments: e.target.value })}
                    placeholder="Share your feedback about speakers, sessions, and arrangements..."
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-ink"
                  />
                </div>
                  </>
                )}
                <button
                  type="submit"
                  disabled={submittingFeedback || feedbackSeminars.length === 0}
                  className="inline-flex items-center gap-2 rounded-xl bg-burgundy px-6 py-2.5 text-sm font-bold text-white hover:bg-burgundy-dark disabled:opacity-50"
                >
                  {submittingFeedback && <Loader2 className="h-4 w-4 animate-spin" />}
                  Submit Feedback
                </button>
              </form>
            )}

            {/* 11-14. SEMINAR VIDEOS / SUBSCRIPTION / DEVICES / LICENSE (100% LIVE DATA) */}
            {activeTab === "videos" && (
              <div className="space-y-6">
                {videoLibrary.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                    No seminar recordings published in your library yet.
                  </div>
                ) : (
                  videoLibrary.map((yr: any) => {
                    const allItems: any[] = Array.isArray(yr.videos) ? yr.videos : [];
                    const albums = allItems.filter((v) => v.kind === "album");
                    const standalone = allItems.filter((v) => v.kind !== "album" && !v.albumId);
                    return (
                      <div key={yr.year} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-5">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                          <div>
                            <span className="rounded-full bg-burgundy/10 px-2.5 py-0.5 text-[10px] font-bold uppercase text-burgundy">
                              {yr.year} Recordings
                            </span>
                            <h3 className="mt-1 font-serif text-xl font-bold text-ink">{yr.title || `Seminar ${yr.year}`}</h3>
                          </div>
                          <span className={`rounded-full px-3 py-1 text-xs font-bold ${yr.allAllowed ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                            {yr.allAllowed ? "✓ All Recordings Unlocked" : "Subscription Available"}
                          </span>
                        </div>

                        {albums.map((alb: any) => {
                          const episodes = allItems
                            .filter((v) => v.kind === "episode" && Number(v.albumId) === Number(alb.id))
                            .sort((a, b) => Number(a.partNo || 0) - Number(b.partNo || 0));
                          return (
                            <div key={alb.id} className="space-y-3">
                              <div className="flex items-center justify-between">
                                <h4 className="font-serif text-lg font-bold text-burgundy">{alb.title}</h4>
                                <span className="text-xs font-semibold text-slate-500">{episodes.length} Sessions</span>
                              </div>
                              <div className="grid gap-3 sm:grid-cols-2">
                                {episodes.map((ep: any) => {
                                  const allowed = Boolean(ep.access?.allowed);
                                  return (
                                    <div key={ep.id} className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                                      <div>
                                        <div className="flex items-center justify-between gap-2">
                                          <span className="rounded bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600 border border-slate-200">
                                            Session {ep.partNo || ep.id}
                                          </span>
                                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${allowed ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"}`}>
                                            {allowed ? "Unlocked" : "Locked"}
                                          </span>
                                        </div>
                                        <p className="mt-2 font-serif text-base font-bold text-ink">{ep.title}</p>
                                        {ep.description && <p className="mt-1 text-xs text-slate-600">{ep.description}</p>}
                                      </div>
                                      <button
                                        type="button"
                                        disabled={!allowed || loadingVideoId === ep.id}
                                        onClick={() => playVideoEpisode(ep)}
                                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-burgundy px-4 py-2 text-xs font-bold text-white transition hover:bg-burgundy-dark disabled:opacity-50"
                                      >
                                        {loadingVideoId === ep.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Video className="h-3.5 w-3.5" />}
                                        {allowed ? "Watch Recording" : "Locked"}
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}

                        {standalone.length > 0 && (
                          <div className="grid gap-3 sm:grid-cols-2">
                            {standalone.map((v: any) => {
                              const allowed = Boolean(v.access?.allowed);
                              return (
                                <div key={v.id} className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                                  <div>
                                    <p className="font-serif text-base font-bold text-ink">{v.title}</p>
                                    {videoDuration(v.duration_sec) && <p className="text-[11px] font-semibold text-slate-500">Duration {videoDuration(v.duration_sec)}</p>}
                                    <p className="text-xs text-slate-500">{v.seminarTitle || yr.title}</p>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={!allowed || loadingVideoId === v.id}
                                    onClick={() => playVideoEpisode(v)}
                                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-burgundy px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                                  >
                                    {loadingVideoId === v.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Video className="h-3.5 w-3.5" />}
                                    {allowed ? "Watch Recording" : "Locked"}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {activeTab === "video-subscription" && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
                <h3 className="font-serif text-xl font-bold text-ink">My Video Subscription &amp; Entitlements</h3>
                <p className="text-xs text-slate-600">Active seminar video access linked to your Doctor account (License: <strong className="font-mono text-burgundy">{videoLicense || "Not issued"}</strong>).</p>
                {videoLibrary.length === 0 ? (
                  <p className="text-sm text-slate-500">No active video subscriptions found.</p>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {videoLibrary.map((yr: any) => (
                      <div key={yr.year} className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                        <div className="flex items-center justify-between">
                          <h4 className="font-serif text-base font-bold text-ink">{yr.title || `Seminar ${yr.year}`}</h4>
                          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${yr.allAllowed ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                            {yr.allAllowed ? "Active" : "Not Subscribed"}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-slate-600">{(yr.videos || []).length} video albums / recordings included</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "video-devices" && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-serif text-xl font-bold text-ink">My Authorized Playback Devices</h3>
                    <p className="text-xs text-slate-500">Using {videoDevices.length} of {videoDeviceLimit} allowed devices.</p>
                  </div>
                  <span className="rounded-full bg-burgundy/10 px-3 py-1 font-mono text-xs font-bold text-burgundy">
                    Limit: {videoDevices.length} / {videoDeviceLimit}
                  </span>
                </div>
                {videoDevices.length === 0 ? (
                  <p className="text-sm text-slate-500">No devices bound to your video license yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {videoDevices.map((d: any, i: number) => (
                      <div key={d.id || i} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                        <div>
                          <p className="font-bold text-ink">{d.label || d.device_name || `Device #${i + 1}`}</p>
                          <p className="mt-0.5 text-slate-500">
                            First seen: {d.firstSeenAt ? formatSeminarDate(d.firstSeenAt) : "—"} · Last active: {d.lastSeenAt ? formatSeminarDate(d.lastSeenAt) : "—"}
                          </p>
                        </div>
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-800">Authorized</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "video-license" && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
                <h3 className="font-serif text-xl font-bold text-ink">My Video License ID &amp; Portal Account</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-burgundy/20 bg-[#F8FAFC] p-5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">DRM Video License ID</p>
                    <p className="mt-2 font-mono text-2xl font-bold tracking-widest text-burgundy">{videoLicense || "Not Generated"}</p>
                    {videoLicense && (
                      <button
                        type="button"
                        onClick={() => { navigator.clipboard?.writeText(videoLicense); showToast("ok", "License ID copied!"); }}
                        className="mt-3 rounded-lg bg-burgundy px-3.5 py-1.5 text-xs font-bold text-white"
                      >
                        Copy License ID
                      </button>
                    )}
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-xs space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Account Details</p>
                    <p><strong>Portal ID:</strong> <span className="font-mono">{accountInfo?.userIdString || user.user_id_string || user.id}</span></p>
                    <p><strong>Email Verified:</strong> {accountInfo?.emailVerified ? "✓ Verified" : "Pending"}</p>
                    <p><strong>Device Quota:</strong> {videoDevices.length} / {videoDeviceLimit} devices</p>
                    {accountInfo?.lastLoginAt && <p><strong>Last Login:</strong> {formatSeminarDate(accountInfo.lastLoginAt)}</p>}
                  </div>
                </div>
              </div>
            )}

            {/* 15-19. ORDERS / PAYMENTS / RECEIPTS / REFUNDS / TRANSACTIONS */}
            {(activeTab === "orders" ||
              activeTab === "payments" ||
              activeTab === "receipts" ||
              activeTab === "refunds" ||
              activeTab === "transactions") && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <h3 className="font-serif text-lg font-bold text-ink">
                  {activeTab === "refunds"
                    ? `Refund & Cancellation Tracking (${refunds.length})`
                    : `Orders, Payments & Receipts (${orders.length})`}
                </h3>

                {activeTab === "payments" && supplementalPayments.length > 0 && (
                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/40 p-4">
                    <h4 className="text-sm font-bold text-ink">Additional payments ({supplementalPayments.length})</h4>
                    <div className="mt-3 space-y-2">
                      {supplementalPayments.map((r: any) => {
                        const paid = String(r.status || "").toLowerCase() === "paid";
                        return (
                          <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm">
                            <div>
                              <p className="font-bold text-ink">{r.title || "—"}</p>
                              {r.description && <p className="text-xs text-slate-500">{r.description}</p>}
                              <p className="text-xs text-slate-500">{r.seminar_title || "—"}</p>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="font-bold text-ink">₹{r.amount ?? "—"}</span>
                              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${paid ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                                {paid ? "Paid" : "Pending"}
                              </span>
                              {paid ? (
                                <span className="font-mono text-[11px] text-slate-500">{r.order_id_string || ""}</span>
                              ) : (
                                <a href="/doctor-classic#payments" className="text-xs font-bold text-burgundy hover:underline">
                                  Pay now
                                </a>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {activeTab === "refunds" ? (
                  refunds.length === 0 ? (
                    <p className="mt-4 text-sm text-slate-500">No refund or cancellation requests found.</p>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {refunds.map((r: any, i: number) => (
                        <div key={i} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs">
                          <div>
                            <p className="font-bold text-ink">{r.order_id_string || `Request #${r.id}`}</p>
                            <p className="text-slate-500">{r.reason || "Cancellation request"}</p>
                          </div>
                          <span className="rounded-full bg-amber-100 px-3 py-1 font-bold capitalize text-amber-800">{r.status || "pending"}</span>
                        </div>
                      ))}
                    </div>
                  )
                ) : orders.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-500">No payment orders recorded yet.</p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[620px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2.5 pr-4 font-bold">Order ID</th>
                          <th className="py-2.5 pr-4 font-bold">Date</th>
                          <th className="py-2.5 pr-4 font-bold">Gateway</th>
                          <th className="py-2.5 pr-4 font-bold">Amount</th>
                          <th className="py-2.5 pr-4 font-bold">Status</th>
                          <th className="py-2.5 font-bold text-right">Receipt</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {orders.map((o: any) => (
                          <tr key={o.id}>
                            <td className="py-3 pr-4 font-mono font-bold text-burgundy">{o.order_id_string}</td>
                            <td className="py-3 pr-4 text-slate-600">{formatSeminarDate(o.payment_date)}</td>
                            <td className="py-3 pr-4 capitalize text-slate-600">{String(o.payment_gateway || "online").replace(/_/g, " ")}</td>
                            <td className="py-3 pr-4 font-bold text-ink">₹{Number(o.amount || 0).toLocaleString("en-IN")}</td>
                            <td className="py-3 pr-4">
                              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold capitalize text-emerald-800">
                                {o.status || "success"}
                              </span>
                            </td>
                            <td className="py-3 text-right">
                              <div className="inline-flex flex-wrap justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    previewCertificatePdf(
                                      `/api/doctor/orders/${o.id}/receipt?userId=${user.id}&format=pdf`,
                                      `Payment Receipt — ${o.order_id_string || o.id}`
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#D1E7E0] bg-[#ECFDF5] px-2.5 py-1.5 font-bold text-burgundy hover:bg-burgundy hover:text-white"
                                >
                                  <Receipt className="h-3.5 w-3.5" /> Preview
                                </button>
                                <a
                                  href={`/api/doctor/orders/${o.id}/receipt?userId=${user.id}&format=pdf`}
                                  download={`VGMF-Receipt-${o.order_id_string || o.id}.pdf`}
                                  className="inline-flex items-center gap-1 rounded-lg bg-burgundy px-2.5 py-1.5 font-bold text-white hover:bg-burgundy-dark"
                                >
                                  <Download className="h-3.5 w-3.5" /> PDF
                                </a>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* 21. SUPPORT TICKETS */}
            {activeTab === "support" && (
              <div className="space-y-4">
                {/* Executive Helpdesk Header Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
                  <div>
                    <h3 className="font-serif text-xl font-bold text-ink">Support Helpdesk</h3>
                    <p className="text-xs text-slate-500">
                      {supportTickets.length} total tickets ·{" "}
                      {supportTickets.filter((t: any) => !/closed|resolved/i.test(String(t.status || ""))).length} open ·{" "}
                      {supportTickets.filter((t: any) => /closed|resolved/i.test(String(t.status || ""))).length} resolved/closed
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowNewTicketModal(true)}
                    className="inline-flex items-center gap-2 rounded-xl bg-burgundy px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#091B36]"
                  >
                    <Send className="h-3.5 w-3.5" /> + Raise New Ticket
                  </button>
                </div>

                {/* 2-Column Helpdesk Split Inbox */}
                <div className="grid overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs lg:grid-cols-12">
                  {/* Left: Ticket List */}
                  <div className="border-b border-slate-200 bg-[#F8FAFC] lg:col-span-5 lg:border-b-0 lg:border-r">
                    <div className="border-b border-slate-200 bg-white px-4 py-3">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Your Tickets ({supportTickets.length})
                      </p>
                    </div>
                    {supportTickets.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-500">
                        No support tickets raised yet. Click <strong>+ Raise New Ticket</strong> above if you need assistance.
                      </div>
                    ) : (
                      <div className="max-h-[540px] divide-y divide-slate-200/70 overflow-y-auto">
                        {supportTickets.map((st: any) => {
                          const activeId = selectedSupportTicket?.id || selectedSupportTicket?.ticket?.id;
                          const isSelected = Number(activeId) === Number(st.id);
                          const stLow = String(st.status || "open").toLowerCase();
                          const badgeCls =
                            stLow === "resolved"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : stLow === "closed"
                              ? "bg-slate-100 text-slate-600 border-slate-200"
                              : "bg-amber-50 text-amber-700 border-amber-200";
                          return (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => openSupportThread(st.id)}
                              className={`flex w-full items-start justify-between gap-3 px-4 py-3.5 text-left transition ${
                                isSelected
                                  ? "border-l-4 border-l-[#0F294D] bg-[#ECFDF5]"
                                  : "bg-white hover:bg-[#F8FAFC]"
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-[11px] font-bold text-[#0F294D]">{st.ticket_id || `#${st.id}`}</span>
                                  <p className="truncate text-sm font-bold text-ink">{st.subject}</p>
                                </div>
                                <p className="mt-1 line-clamp-1 text-xs text-slate-500">{st.description}</p>
                              </div>
                              <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold capitalize ${badgeCls}`}>
                                {st.status}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Right: Live Conversation Thread */}
                  <div className="flex min-h-[460px] flex-col bg-white lg:col-span-7">
                    {selectedSupportTicket ? (
                      <>
                        {/* Thread Header */}
                        <div className="flex items-center justify-between gap-3 bg-burgundy px-5 py-3.5 text-white">
                          <div className="min-w-0">
                            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-blue-200">
                              Ticket {selectedSupportTicket.ticket_id || selectedSupportTicket.ticket?.ticket_id || `#${selectedSupportTicket.id || selectedSupportTicket.ticket?.id}`} ·{" "}
                              {selectedSupportTicket.status || selectedSupportTicket.ticket?.status || "Active"}
                            </span>
                            <h4 className="truncate font-serif text-base font-bold text-white">
                              {selectedSupportTicket.subject || selectedSupportTicket.ticket?.subject}
                            </h4>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedSupportTicket(null)}
                            className="rounded-lg bg-white/15 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/25"
                          >
                            Close
                          </button>
                        </div>

                        {/* Chat Bubbles */}
                        <div className="flex-1 space-y-3 overflow-y-auto bg-[#F8FAFC] p-5 max-h-[380px]">
                          {(selectedSupportTicket.messages || selectedSupportTicket.replies || []).length === 0 ? (
                            <p className="text-center text-xs text-slate-500">No messages in this thread yet.</p>
                          ) : (
                            (selectedSupportTicket.messages || selectedSupportTicket.replies || []).map((m: any, idx: number) => {
                              const isDoctor = /user|doctor/i.test(String(m.sender_type || ""));
                              return (
                                <div key={idx} className={`flex flex-col ${isDoctor ? "items-end" : "items-start"}`}>
                                  <span className="mb-1 px-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                    {isDoctor ? "You" : "VGMF Support"}
                                  </span>
                                  <div
                                    className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-2xs ${
                                      isDoctor
                                        ? "rounded-br-sm bg-burgundy text-white"
                                        : "rounded-bl-sm border border-blue-100 bg-[#ECFDF5] text-slate-800"
                                    }`}
                                  >
                                    <p className="whitespace-pre-line">{m.message || m.body}</p>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>

                        {/* Reply Composer */}
                        <form onSubmit={handleReplySupport} className="flex items-center gap-2 border-t border-slate-200 bg-white p-3.5">
                          <input
                            type="text"
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder="Write a reply to VGMF Support..."
                            className="flex-1 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-ink outline-none focus:border-[#0F294D] focus:bg-white"
                          />
                          <button
                            type="submit"
                            disabled={sendingReply || !replyText.trim()}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-burgundy px-4 py-2.5 text-xs font-bold text-white hover:bg-[#091B36] disabled:opacity-50"
                          >
                            {sendingReply ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                            Send
                          </button>
                        </form>
                      </>
                    ) : (
                      <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#0F294D]">
                          <LifeBuoy className="h-6 w-6" />
                        </div>
                        <h4 className="mt-3 font-serif text-lg font-bold text-ink">Select a Support Conversation</h4>
                        <p className="mt-1 max-w-sm text-xs text-slate-500">
                          Click any ticket on the left to read replies from VGMF Support or send a follow-up message.
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Raise New Ticket Modal */}
                {showNewTicketModal && (
                  <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-[#091B36]/70 p-4 backdrop-blur-xs"
                    onClick={() => setShowNewTicketModal(false)}
                  >
                    <form
                      onSubmit={async (e) => {
                        await handleCreateSupportTicket(e);
                        setShowNewTicketModal(false);
                      }}
                      onClick={(e) => e.stopPropagation()}
                      className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4"
                    >
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <h3 className="font-serif text-xl font-bold text-ink">Raise a Support Ticket</h3>
                        <button
                          type="button"
                          onClick={() => setShowNewTicketModal(false)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-ink"
                        >
                          <X className="h-5 w-5" />
                        </button>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600">Category</label>
                        <select
                          value={newTicket.category}
                          onChange={(e) => setNewTicket({ ...newTicket, category: e.target.value })}
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-sm"
                        >
                          <option value="general">General Help</option>
                          <option value="registration">Seminar Registration</option>
                          <option value="payment">Payment / Receipt</option>
                          <option value="certificate">Certificate Issue</option>
                          <option value="ticket">QR e-Ticket</option>
                          <option value="videos">Seminar Videos</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600">Subject</label>
                        <input
                          type="text"
                          required
                          value={newTicket.subject}
                          onChange={(e) => setNewTicket({ ...newTicket, subject: e.target.value })}
                          placeholder="Brief summary of your issue"
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm outline-none focus:border-[#0F294D] focus:bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600">Description</label>
                        <textarea
                          rows={4}
                          required
                          value={newTicket.description}
                          onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })}
                          placeholder="Describe how our team can help..."
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-sm outline-none focus:border-[#0F294D] focus:bg-white"
                        />
                      </div>
                      <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                        <button
                          type="button"
                          onClick={() => setShowNewTicketModal(false)}
                          className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={creatingTicket}
                          className="inline-flex items-center gap-2 rounded-xl bg-burgundy px-5 py-2 text-xs font-bold text-white hover:bg-[#091B36] disabled:opacity-50"
                        >
                          {creatingTicket ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                          Submit Ticket
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            )}

            {/* 22. CHANGE PASSWORD */}
            {activeTab === "reset-pwd" && (
              <form onSubmit={handleChangePassword} className="max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
                <h3 className="font-serif text-xl font-bold text-ink">Change Portal Password</h3>
                <div>
                  <label className="block text-xs font-bold text-slate-600">Current Password</label>
                  <input
                    type="password"
                    required
                    value={pwdForm.currentPassword}
                    onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600">New Password</label>
                  <input
                    type="password"
                    required
                    value={pwdForm.newPassword}
                    onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600">Confirm New Password</label>
                  <input
                    type="password"
                    required
                    value={pwdForm.confirmPassword}
                    onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingPwd}
                  className="inline-flex items-center gap-2 rounded-xl bg-burgundy px-6 py-2.5 text-sm font-bold text-white hover:bg-burgundy-dark disabled:opacity-50"
                >
                  {savingPwd && <Loader2 className="h-4 w-4 animate-spin" />}
                  Update Password
                </button>
              </form>
            )}
          </main>
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_20px_-12px_rgba(11,31,58,0.25)] backdrop-blur lg:hidden">
        <div className="grid grid-cols-5">
          {[
            { id: "dashboard" as TabId, label: "Home", icon: LayoutDashboard },
            { id: "seminars" as TabId, label: "Seminars", icon: Calendar },
            { id: "ticket" as TabId, label: "E-Tickets", icon: Ticket },
            { id: "certificate" as TabId, label: "Certificates", icon: Award },
          ]
            .filter((item) => visibleNav.some((n) => n.id === item.id))
            .map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => switchTab(item.id)}
                  className={`relative flex flex-col items-center justify-center gap-1 pb-2 pt-2.5 text-[11px] font-bold ${
                    active ? "text-burgundy" : "text-slate-500"
                  }`}
                >
                  {active && <span className="absolute inset-x-5 top-0 h-[3px] rounded-b-full bg-burgundy" />}
                  <span className={`flex h-8 w-12 items-center justify-center rounded-full ${active ? "bg-burgundy/10" : ""}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="flex flex-col items-center justify-center gap-1 pb-2 pt-2.5 text-[11px] font-bold text-ink"
          >
            <span className="flex h-8 w-12 items-center justify-center rounded-full bg-[#F7F3EA] ring-1 ring-gold/50">
              <Menu className="h-5 w-5 text-burgundy" />
            </span>
            <span>All Menu</span>
          </button>
        </div>
      </nav>

      {/* Ticket Preview Modal */}
      {ticketPreviewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => { if (ticketPreviewUrl?.startsWith("blob:")) URL.revokeObjectURL(ticketPreviewUrl); setTicketPreviewUrl(null); setCertPreviewDownloadUrl(null); }}
        >
          <div
            className="flex h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <h3 className="font-serif text-base font-bold text-ink">{ticketPreviewTitle}</h3>
              <div className="flex items-center gap-2">
                <a
                  href={certPreviewDownloadUrl || ticketPreviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-burgundy px-3 py-1.5 text-xs font-bold text-white"
                >
                  <Printer className="h-3.5 w-3.5" /> Print / Full Page
                </a>
                <button
                  type="button"
                  onClick={() => setTicketPreviewUrl(null)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <iframe
              src={ticketPreviewUrl}
              title={ticketPreviewTitle}
              className="h-full w-full flex-1 border-0 bg-[#F8FAFC]"
            />
          </div>
        </div>
      )}

      {/* Inline Seminar Video Player Modal */}
      {playingVideo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs" onClick={() => setPlayingVideo(null)}>
          <div className="w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div>
                <h3 className="font-serif text-base font-bold text-ink">{playingVideo.title}</h3>
                {playingVideo.watermark && <p className="text-[11px] text-slate-500">Licensed to: {playingVideo.watermark}</p>}
              </div>
              <button type="button" onClick={() => setPlayingVideo(null)} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="relative bg-black">
              <video
                src={playingVideo.url}
                controls
                autoPlay
                controlsList="nodownload"
                onLoadedMetadata={(e) => {
                  const saved = Number(localStorage.getItem(`seminar_video_pos_${playingVideo.id ?? playingVideo.title}`) || 0);
                  const el = e.currentTarget;
                  if (saved > 5 && saved < (el.duration || Infinity) - 5) {
                    el.currentTime = saved;
                    showToast("ok", `Resumed from ${videoDuration(saved)}`);
                  }
                }}
                onTimeUpdate={(e) => {
                  const t = Math.floor(e.currentTarget.currentTime);
                  if (t % 5 === 0) localStorage.setItem(`seminar_video_pos_${playingVideo.id ?? playingVideo.title}`, String(t));
                }}
                onEnded={() => localStorage.removeItem(`seminar_video_pos_${playingVideo.id ?? playingVideo.title}`)}
                onContextMenu={(e) => e.preventDefault()}
                className="max-h-[75vh] w-full"
              />
            </div>
          </div>
        </div>
      )}

      {/* Printable Receipt Modal */}
      {receiptOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setReceiptOrder(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-serif text-lg font-bold text-ink">Payment Receipt</h3>
              <button type="button" onClick={() => setReceiptOrder(null)} className="text-slate-400 hover:text-ink">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-2.5 text-xs">
              <p><strong>Organization:</strong> Vaidya Gogate Memorial Foundation</p>
              <p><strong>Doctor:</strong> Dr. {fullName}</p>
              <p><strong>Order ID:</strong> <span className="font-mono font-bold text-burgundy">{receiptOrder.order_id_string}</span></p>
              <p><strong>Date:</strong> {formatSeminarDate(receiptOrder.payment_date)}</p>
              <p><strong>Amount Paid:</strong> <strong className="text-base text-ink">₹{Number(receiptOrder.amount || 0).toLocaleString("en-IN")}</strong></p>
              <p><strong>Gateway:</strong> {String(receiptOrder.payment_gateway || "Online").replace(/_/g, " ")}</p>
              <p><strong>Status:</strong> <span className="font-bold uppercase text-emerald-700">{receiptOrder.status}</span></p>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <a
                href={`/api/doctor/orders/${receiptOrder.id}/receipt?userId=${user.id}&format=pdf`}
                download={`VGMF-Receipt-${receiptOrder.order_id_string || receiptOrder.id}.pdf`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-burgundy px-4 py-2 text-xs font-bold text-white hover:bg-burgundy-dark"
              >
                <Download className="h-3.5 w-3.5" /> Download Receipt PDF
              </a>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-burgundy px-4 py-2 text-xs font-bold text-white"
              >
                <Printer className="h-3.5 w-3.5" /> Print Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
