"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import Link from "next/link";
import { Award, Camera, CameraOff, CheckCircle2, Search, ShieldCheck, XCircle } from "lucide-react";

export default function CertScannerClient() {
  const [token, setToken] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [pending, setPending] = useState<any>(null);
  const [emailCode, setEmailCode] = useState("");
  const [status, setStatus] = useState<{ kind: "ok" | "error" | "info"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [verifiedCount, setVerifiedCount] = useState(0);
  const scannerRef = useRef<any>(null);

  useEffect(() => () => { stopCamera(); }, []);

  async function stopCamera() {
    if (scannerRef.current) {
      try { await scannerRef.current.stop(); await scannerRef.current.clear(); } catch {}
      scannerRef.current = null;
    }
    setCameraActive(false);
  }

  async function startCamera() {
    const Html5Qrcode = (window as any).Html5Qrcode;
    if (!Html5Qrcode) {
      setStatus({ kind: "error", text: "Camera engine still loading — try again in a second." });
      return;
    }
    await stopCamera();
    try {
      const inst = new Html5Qrcode("vgmf-cert-qr-reader");
      scannerRef.current = inst;
      await inst.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decoded: string) => {
          stopCamera();
          lookupCertificate(decoded);
        },
        () => {}
      );
      setCameraActive(true);
    } catch (err: any) {
      setStatus({ kind: "error", text: err?.message || "Camera access denied." });
    }
  }

  async function lookupCertificate(raw: string) {
    const cleaned = String(raw || "").trim();
    if (!cleaned) return;
    setBusy(true);
    setPending(null);
    setStatus(null);
    try {
      const res = await fetch("/api/public/certificate-verify/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: cleaned }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) throw new Error(data?.error || "Certificate record not found");
      setPending({ ...data, token: cleaned });
      setStatus({
        kind: "info",
        text: `Found ${data.certKind || "Participation"} certificate for ${data.displayName || "Delegate"}.`,
      });
    } catch (err: any) {
      setStatus({ kind: "error", text: err?.message || "Verification failed." });
    } finally {
      setBusy(false);
    }
  }

  async function sendOtp() {
    if (!pending?.token) return;
    setBusy(true);
    try {
      const res = await fetch("/api/public/certificate-verify/otp/send-both", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: pending.token }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Could not send verification OTP");
      setStatus({ kind: "info", text: data?.message || "Verification OTP sent to registered email/phone." });
    } catch (err: any) {
      setStatus({ kind: "error", text: err?.message || "Failed to send OTP." });
    } finally {
      setBusy(false);
    }
  }

  async function confirmCertificate(e: React.FormEvent) {
    e.preventDefault();
    if (!pending?.token || !emailCode.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/public/certificate-verify/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: pending.token, emailCode: emailCode.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) throw new Error(data?.error || "Invalid verification code");
      setVerifiedCount((c) => c + 1);
      setStatus({
        kind: "ok",
        text: `Authentic ${data.certKind === "volunteer" ? "Volunteer" : "Participation"} Certificate confirmed for ${data.displayName || pending.displayName}.`,
      });
      setPending(null);
      setEmailCode("");
    } catch (err: any) {
      setStatus({ kind: "error", text: err?.message || "Confirmation failed." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAFBFC] text-[#0F172A]">
      <Script src="https://unpkg.com/html5-qrcode" strategy="afterInteractive" />
      <header className="border-b border-[#D1E7E0] bg-white px-4 py-3.5 sm:px-6">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/api/branding/logo/file" alt="VGMF" className="h-9 w-9 rounded-lg border border-[#D1E7E0] p-0.5 object-contain" />
            <div>
              <h1 className="font-serif text-lg font-bold text-[#0D5C4D]">Certificate Verification Scanner</h1>
              <p className="text-xs text-[#64748B]">Vaidya Gogate Memorial Foundation · Verified: {verifiedCount}</p>
            </div>
          </div>
          <Link href="/" className="rounded-xl border border-[#0F766E] bg-white px-3.5 py-2 text-xs font-bold text-[#0F766E] hover:bg-[#ECFDF5]">
            ← Home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl p-4 sm:p-6 space-y-5">
        <div className="rounded-2xl border border-[#D1E7E0] bg-white p-5 space-y-4">
          <div className="rounded-2xl border border-[#D1E7E0] bg-[#F8FAFC] p-4 text-center">
            <div id="vgmf-cert-qr-reader" className="mx-auto max-w-sm min-h-[200px]" />
            <div className="mt-3">
              {!cameraActive ? (
                <button
                  type="button"
                  onClick={startCamera}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0D5C4D]"
                >
                  <Camera className="h-4 w-4" /> Scan Certificate QR
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-700"
                >
                  <CameraOff className="h-4 w-4" /> Stop Camera
                </button>
              )}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              lookupCertificate(token);
            }}
            className="flex gap-2"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                type="text"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Enter Certificate Verification Token or URL..."
                className="w-full rounded-xl border border-[#CBD5E1] bg-white py-2.5 pl-9 pr-3 text-sm focus:border-[#0F766E] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={busy || !token.trim()}
              className="rounded-xl bg-[#0F766E] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0D5C4D] disabled:opacity-50"
            >
              {busy ? "Checking..." : "Lookup"}
            </button>
          </form>

          {status && (
            <div
              className={`flex items-center gap-2.5 rounded-xl border p-4 text-xs font-semibold ${
                status.kind === "ok"
                  ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]"
                  : status.kind === "error"
                    ? "border-red-200 bg-red-50 text-red-700"
                    : "border-[#D1E7E0] bg-[#F0FDFA] text-[#0D5C4D]"
              }`}
            >
              {status.kind === "ok" ? <CheckCircle2 className="h-5 w-5 shrink-0" /> : status.kind === "error" ? <XCircle className="h-5 w-5 shrink-0" /> : <Award className="h-5 w-5 shrink-0" />}
              <span>{status.text}</span>
            </div>
          )}

          {pending && (
            <div className="rounded-2xl border border-[#D1E7E0] bg-[#F0FDFA] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-[#0F172A]">{pending.displayName}</p>
                  <p className="text-xs text-[#475569]">{pending.seminar?.title || "VGMF National Seminar"}</p>
                </div>
                <button
                  type="button"
                  onClick={sendOtp}
                  disabled={busy}
                  className="rounded-xl border border-[#0F766E] bg-white px-3 py-1.5 text-xs font-bold text-[#0F766E] hover:bg-[#ECFDF5]"
                >
                  Send Verification OTP
                </button>
              </div>
              <form onSubmit={confirmCertificate} className="flex gap-2">
                <input
                  type="text"
                  value={emailCode}
                  onChange={(e) => setEmailCode(e.target.value)}
                  placeholder="Enter OTP code to confirm..."
                  className="flex-1 rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={busy || !emailCode.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-bold text-white hover:bg-[#0D5C4D]"
                >
                  <ShieldCheck className="h-4 w-4" /> Confirm
                </button>
              </form>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
