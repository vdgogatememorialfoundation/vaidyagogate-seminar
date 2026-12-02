"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import { QrCode, Camera, CameraOff, CheckCircle2, AlertTriangle, XCircle, BookOpen, History, Search } from "lucide-react";
import PortalLoginCard from "./PortalLoginCard";
import PortalShell from "./PortalShell";
import { PortalUser, loadPortalUser, clearPortalUser } from "./PortalAuthHelper";

interface ScanRecord {
  time: string;
  code: string;
  status: "ok" | "warn" | "error";
  title: string;
  detail: string;
}

export default function ScannerPortalClient() {
  const [user, setUser] = useState<PortalUser | null>(null);
  const [ready, setReady] = useState(false);
  const [activeTab, setActiveTab] = useState("checkin");
  const [seminars, setSeminars] = useState<any[]>([]);
  const [seminarId, setSeminarId] = useState<string>("");
  const [eventId, setEventId] = useState<string>("");
  const [dayId, setDayId] = useState<string>("");
  const [manualCode, setManualCode] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [qrLibReady, setQrLibReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lastResult, setLastResult] = useState<ScanRecord | null>(null);
  const [history, setHistory] = useState<ScanRecord[]>([]);
  const [bookPreview, setBookPreview] = useState<any>(null);
  const scannerRef = useRef<any>(null);
  const lastScanRef = useRef<{ code: string; at: number }>({ code: "", at: 0 });

  useEffect(() => {
    setUser(loadPortalUser("scanner"));
    setReady(true);
  }, []);

  async function loadSeminars() {
    try {
      const res = await fetch("/api/scanner/checkin-seminars", { cache: "no-store" });
      if (!res.ok) return;
      const list = await res.json();
      const arr = Array.isArray(list) ? list : [];
      setSeminars(arr);
      if (arr.length && !seminarId) {
        setSeminarId(String(arr[0].id));
      }
    } catch {}
  }

  useEffect(() => {
    if (user) loadSeminars();
  }, [user]);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const selectedSeminar = seminars.find((s) => String(s.id) === String(seminarId)) || null;
  const subEvents: any[] = selectedSeminar?.events || selectedSeminar?.subEvents || [];
  const days: any[] = selectedSeminar?.days || [];

  async function stopCamera() {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        await scannerRef.current.clear();
      } catch {}
      scannerRef.current = null;
    }
    setCameraActive(false);
  }

  async function startCamera() {
    const Html5Qrcode = (window as any).Html5Qrcode;
    if (!Html5Qrcode) {
      setLastResult({
        time: new Date().toLocaleTimeString(),
        code: "-",
        status: "error",
        title: "Camera Scanner Library Loading",
        detail: "Please wait a second and tap Start Camera again, or use manual QR input below.",
      });
      return;
    }
    await stopCamera();
    try {
      const instance = new Html5Qrcode("vgmf-next-qr-reader");
      scannerRef.current = instance;
      await instance.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText: string) => {
          const now = Date.now();
          if (lastScanRef.current.code === decodedText && now - lastScanRef.current.at < 3000) return;
          lastScanRef.current = { code: decodedText, at: now };
          handleScan(decodedText);
        },
        () => {}
      );
      setCameraActive(true);
    } catch (err: any) {
      setLastResult({
        time: new Date().toLocaleTimeString(),
        code: "-",
        status: "error",
        title: "Camera Permission Needed",
        detail: err?.message || "Unable to open rear camera. Allow camera permission or enter code manually.",
      });
    }
  }

  async function handleScan(rawCode: string) {
    const code = String(rawCode || "").trim();
    if (!code || !user) return;
    setBusy(true);
    setBookPreview(null);
    const time = new Date().toLocaleTimeString();

    try {
      if (activeTab === "books") {
        const res = await fetch("/api/scanner/volunteer-book-fulfill", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ qrData: code, scannerUserId: Number(user.id), previewOnly: true }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.error || data?.message || "Book order not found");
        setBookPreview({ ...data, qrData: code });
        const rec: ScanRecord = {
          time,
          code,
          status: "warn",
          title: data?.orderNo ? `Order #${data.orderNo} Found` : "Book Order Preview Ready",
          detail: data?.customerName || data?.message || "Review details below and confirm handover.",
        };
        setLastResult(rec);
        setHistory((prev) => [rec, ...prev].slice(0, 50));
      } else {
        const res = await fetch("/api/scanner/mark", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            qrData: code,
            scannerUserId: Number(user.id),
            seminarId: seminarId ? Number(seminarId) : undefined,
            eventId: eventId ? Number(eventId) : undefined,
            dayId: dayId ? Number(dayId) : undefined,
          }),
        });
        const data = await res.json().catch(() => ({}));
        const already = Boolean(data?.alreadyScanned || /already/i.test(data?.message || data?.error || ""));
        const ok = res.ok && !data?.error;
        const rec: ScanRecord = {
          time,
          code,
          status: ok ? (already ? "warn" : "ok") : "error",
          title: ok
            ? data?.delegateName || data?.name || data?.message || "Check-In Confirmed"
            : data?.error || data?.message || "Verification Failed",
          detail: ok
            ? [data?.ticketNumber || data?.ticket_code, data?.passType || data?.role, data?.message].filter(Boolean).join(" · ")
            : data?.details || `HTTP ${res.status}`,
        };
        setLastResult(rec);
        setHistory((prev) => [rec, ...prev].slice(0, 50));
      }
    } catch (err: any) {
      const rec: ScanRecord = {
        time,
        code,
        status: "error",
        title: "Scan Failed",
        detail: err?.message || "Network or verification error",
      };
      setLastResult(rec);
      setHistory((prev) => [rec, ...prev].slice(0, 50));
    } finally {
      setBusy(false);
    }
  }

  async function confirmBookFulfill() {
    if (!bookPreview?.qrData || !user) return;
    setBusy(true);
    try {
      const res = await fetch("/api/scanner/volunteer-book-fulfill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ qrData: bookPreview.qrData, scannerUserId: Number(user.id), previewOnly: false }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Fulfillment failed");
      const rec: ScanRecord = {
        time: new Date().toLocaleTimeString(),
        code: bookPreview.qrData,
        status: "ok",
        title: "Book Handover Confirmed",
        detail: data?.message || "Order marked delivered at venue desk.",
      };
      setLastResult(rec);
      setHistory((prev) => [rec, ...prev].slice(0, 50));
      setBookPreview(null);
    } catch (err: any) {
      setLastResult({
        time: new Date().toLocaleTimeString(),
        code: bookPreview.qrData,
        status: "error",
        title: "Handover Failed",
        detail: err?.message || "Could not confirm book handover.",
      });
    } finally {
      setBusy(false);
    }
  }

  if (!ready) return null;
  if (!user) {
    return (
      <PortalLoginCard
        portal="scanner"
        title="Gate & Attendance Scanner"
        subtitle="QR check-in, meal passes & venue book handover"
        onAuthenticated={setUser}
      />
    );
  }

  const okCount = history.filter((h) => h.status === "ok").length;
  const warnCount = history.filter((h) => h.status === "warn").length;
  const errCount = history.filter((h) => h.status === "error").length;

  return (
    <>
      <Script
        src="https://unpkg.com/html5-qrcode"
        strategy="afterInteractive"
        onLoad={() => setQrLibReady(true)}
      />
      <PortalShell
        portalTitle="Gate Scanner"
        portalBadge="VGMF Attendance Ops"
        user={user}
        activeTab={activeTab}
        onSelectTab={(t) => { setActiveTab(t); setBookPreview(null); }}
        onRefresh={loadSeminars}
        onSignOut={() => { stopCamera(); clearPortalUser("scanner"); setUser(null); }}
        navItems={[
          { id: "checkin", label: "Gate QR Check-In", icon: <QrCode className="h-4 w-4" />, group: "Scanner Modes" },
          { id: "books", label: "Book Desk Handover", icon: <BookOpen className="h-4 w-4" />, group: "Scanner Modes" },
          { id: "history", label: "Session Scan Log", icon: <History className="h-4 w-4" />, badge: history.length, group: "Activity" },
        ]}
      >
        {/* Stats Row */}
        <div className="mb-5 grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-[#D1E7E0] bg-white p-4 border-t-4 border-t-[#0F766E]">
            <p className="text-[11px] font-bold uppercase text-[#64748B]">Verified</p>
            <p className="mt-1 text-2xl font-extrabold text-[#0F766E]">{okCount}</p>
          </div>
          <div className="rounded-2xl border border-[#D1E7E0] bg-white p-4 border-t-4 border-t-[#B8860B]">
            <p className="text-[11px] font-bold uppercase text-[#64748B]">Warnings</p>
            <p className="mt-1 text-2xl font-extrabold text-[#B8860B]">{warnCount}</p>
          </div>
          <div className="rounded-2xl border border-[#D1E7E0] bg-white p-4 border-t-4 border-t-red-600">
            <p className="text-[11px] font-bold uppercase text-[#64748B]">Rejected</p>
            <p className="mt-1 text-2xl font-extrabold text-red-600">{errCount}</p>
          </div>
        </div>

        {activeTab !== "history" ? (
          <div className="grid gap-5 lg:grid-cols-2">
            {/* Left: Camera & Manual Controls */}
            <div className="rounded-2xl border border-[#D1E7E0] bg-white p-5 space-y-4">
              {activeTab === "checkin" && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-bold text-[#0F172A]">Active Seminar</label>
                    <select
                      value={seminarId}
                      onChange={(e) => { setSeminarId(e.target.value); setEventId(""); setDayId(""); }}
                      className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                    >
                      {seminars.length === 0 && <option value="">No active check-in seminars</option>}
                      {seminars.map((s) => (
                        <option key={s.id} value={s.id}>{s.title || `Seminar #${s.id}`}</option>
                      ))}
                    </select>
                  </div>
                  {subEvents.length > 0 && (
                    <div>
                      <label className="mb-1 block text-xs font-bold text-[#0F172A]">Session / Sub-Event</label>
                      <select
                        value={eventId}
                        onChange={(e) => setEventId(e.target.value)}
                        className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
                      >
                        <option value="">Main Gate Check-In</option>
                        {subEvents.map((ev: any) => (
                          <option key={ev.id} value={ev.id}>{ev.title || ev.name}</option>
                        ))}
                      </select>
                    </div>
                  )}
                  {days.length > 0 && (
                    <div>
                      <label className="mb-1 block text-xs font-bold text-[#0F172A]">Event Day</label>
                      <select
                        value={dayId}
                        onChange={(e) => setDayId(e.target.value)}
                        className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
                      >
                        <option value="">All / Auto Day</option>
                        {days.map((d: any) => (
                          <option key={d.id} value={d.id}>{d.label || d.day_date || `Day ${d.id}`}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}

              <div className="overflow-hidden rounded-2xl border border-[#D1E7E0] bg-[#F8FAFC] p-3 text-center">
                <div id="vgmf-next-qr-reader" className="mx-auto max-w-sm min-h-[220px]" />
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  {!cameraActive ? (
                    <button
                      type="button"
                      onClick={startCamera}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0D5C4D]"
                    >
                      <Camera className="h-4 w-4" /> Start Camera Scanner
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-700 hover:bg-red-100"
                    >
                      <CameraOff className="h-4 w-4" /> Stop Camera
                    </button>
                  )}
                </div>
                {!qrLibReady && <p className="mt-2 text-[11px] text-[#64748B]">Initializing camera engine…</p>}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleScan(manualCode);
                  setManualCode("");
                }}
                className="flex gap-2"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                  <input
                    type="text"
                    value={manualCode}
                    onChange={(e) => setManualCode(e.target.value)}
                    placeholder="Or enter Ticket / QR / Order code manually..."
                    className="w-full rounded-xl border border-[#CBD5E1] bg-white py-2.5 pl-9 pr-3 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy || !manualCode.trim()}
                  className="rounded-xl bg-[#0F766E] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0D5C4D] disabled:opacity-50"
                >
                  {busy ? "Checking..." : "Verify"}
                </button>
              </form>
            </div>

            {/* Right: Live Verification Result */}
            <div className="rounded-2xl border border-[#D1E7E0] bg-white p-5 space-y-4">
              <h2 className="font-serif text-base font-bold text-[#0F172A]">Live Verification Status</h2>

              {!lastResult ? (
                <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-10 text-center text-xs text-[#64748B]">
                  Point the camera at a delegate E-Ticket QR code or enter a ticket number to verify check-in.
                </div>
              ) : (
                <div
                  className={`rounded-2xl border p-5 ${
                    lastResult.status === "ok"
                      ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]"
                      : lastResult.status === "warn"
                        ? "border-amber-200 bg-amber-50 text-amber-900"
                        : "border-red-200 bg-red-50 text-red-800"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {lastResult.status === "ok" ? (
                      <CheckCircle2 className="h-6 w-6 shrink-0 text-[#0F766E]" />
                    ) : lastResult.status === "warn" ? (
                      <AlertTriangle className="h-6 w-6 shrink-0 text-amber-600" />
                    ) : (
                      <XCircle className="h-6 w-6 shrink-0 text-red-600" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-base font-extrabold">{lastResult.title}</p>
                      <p className="mt-1 text-xs">{lastResult.detail}</p>
                      <p className="mt-2 font-mono text-[11px] opacity-75">
                        Code: {lastResult.code} · {lastResult.time}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {bookPreview && (
                <div className="rounded-2xl border border-[#D1E7E0] bg-[#F0FDFA] p-4 space-y-2">
                  <p className="text-xs font-extrabold uppercase text-[#0D5C4D]">Confirm Book Handover</p>
                  <p className="text-sm font-bold text-[#0F172A]">
                    {bookPreview.customerName || "Delegate"} · Order #{bookPreview.orderNo || bookPreview.orderId}
                  </p>
                  <p className="text-xs text-[#475569]">
                    {bookPreview.itemsSummary || bookPreview.message || "Ready for venue counter handover"}
                  </p>
                  <button
                    type="button"
                    onClick={confirmBookFulfill}
                    disabled={busy}
                    className="mt-2 rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-bold text-white hover:bg-[#0D5C4D]"
                  >
                    {busy ? "Confirming..." : "Confirm Handover & Mark Delivered"}
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#D1E7E0] bg-white p-5">
            <h2 className="mb-3 font-serif text-base font-bold text-[#0F172A]">Session Scan Log ({history.length})</h2>
            {history.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#64748B]">No scans recorded in this session yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#D1E7E0] bg-[#ECFDF5] text-[#0D5C4D]">
                      <th className="px-3 py-2.5 font-bold">Time</th>
                      <th className="px-3 py-2.5 font-bold">Status</th>
                      <th className="px-3 py-2.5 font-bold">Result</th>
                      <th className="px-3 py-2.5 font-bold">Code</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((h, i) => (
                      <tr key={i} className="border-b border-[#E2E8F0]">
                        <td className="px-3 py-2.5 font-mono text-[#64748B]">{h.time}</td>
                        <td className="px-3 py-2.5 font-bold uppercase">{h.status}</td>
                        <td className="px-3 py-2.5">
                          <p className="font-bold text-[#0F172A]">{h.title}</p>
                          <p className="text-[#64748B]">{h.detail}</p>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[#475569]">{h.code}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </PortalShell>
    </>
  );
}
