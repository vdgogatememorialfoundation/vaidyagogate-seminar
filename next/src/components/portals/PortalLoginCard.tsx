"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Lock, Mail, KeyRound, ArrowRight, ShieldCheck } from "lucide-react";
import { PortalUser, savePortalUser } from "./PortalAuthHelper";

interface PortalLoginCardProps {
  portal: "admin" | "staff" | "judge" | "scanner";
  title: string;
  subtitle: string;
  allowedRoles?: string[];
  onAuthenticated: (user: PortalUser) => void;
}

export default function PortalLoginCard({
  portal,
  title,
  subtitle,
  allowedRoles,
  onAuthenticated,
}: PortalLoginCardProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpChannel, setOtpChannel] = useState<"email" | "phone">("email");
  const [otpHint, setOtpHint] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("sso_error");
    if (!code) return;
    const msgs: Record<string, string> = {
      expired: "Google / VGMF sign-in expired. Please try again.",
      banned: "This account is blocked. Please contact support.",
      disabled: "This account is disabled. Please contact support.",
    };
    setError(msgs[code] || "Google / VGMF sign-in failed. Please try again or use your portal login.");
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Please enter your email/ID and password.");
      return;
    }
    setLoading(true);
    try {
      // Check if OTP is required for this login
      const preRes = await fetch("/api/auth/login-otp/precheck", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password, portal }),
      }).catch(() => null);

      if (preRes && preRes.ok) {
        const pre = await preRes.json().catch(() => ({}));
        if (pre?.otpRequired) {
          const sendRes = await fetch("/api/auth/login-otp/send-both", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: email.trim(), password, portal }),
          });
          const sendData = await sendRes.json().catch(() => ({}));
          if (!sendRes.ok) {
            throw new Error(sendData?.error || "Failed to send login OTP.");
          }
          setOtpHint(sendData?.message || "Verification OTP sent to your registered email / phone.");
          setOtpStep(true);
          setLoading(false);
          return;
        }
      }

      // Direct login
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password, portal }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || data?.message || "Invalid credentials");
      const user: PortalUser = data?.user || data;
      if (!user || !user.id) throw new Error("Login succeeded but no user profile returned.");

      if (allowedRoles && allowedRoles.length > 0) {
        const role = String(user.role || "").toLowerCase();
        if (role && !allowedRoles.includes(role) && role !== "super_admin" && role !== "admin") {
          throw new Error(`This account (${role}) does not have access to ${title}.`);
        }
      }

      savePortalUser(portal, user);
      onAuthenticated(user);
    } catch (err: any) {
      setError(err?.message || "Sign in failed. Please verify your credentials.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!otpCode.trim()) {
      setError("Please enter the OTP code.");
      return;
    }
    setLoading(true);
    try {
      const verRes = await fetch("/api/auth/login-otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
          channel: otpChannel,
          code: otpCode.trim(),
          portal,
        }),
      });
      const verData = await verRes.json().catch(() => ({}));
      if (!verRes.ok) throw new Error(verData?.error || "OTP verification failed.");

      const loginRes = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
          portal,
          otpToken: verData?.otpToken || verData?.token,
          otpVerified: true,
        }),
      });
      const data = await loginRes.json().catch(() => ({}));
      if (!loginRes.ok) throw new Error(data?.error || "Login failed after OTP verification.");
      const user: PortalUser = data?.user || data;
      savePortalUser(portal, user);
      onAuthenticated(user);
    } catch (err: any) {
      setError(err?.message || "OTP verification failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAFBFC] px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-[#D1E7E0] bg-white p-7 shadow-sm">
        <div className="flex items-center gap-3 border-b border-[#E2E8F0] pb-5">
          <img
            src="/api/branding/logo/file"
            alt="VGMF"
            className="h-12 w-12 rounded-xl border border-[#D1E7E0] bg-white object-contain p-1"
          />
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#B8860B]">
              Vaidya Gogate Memorial Foundation
            </p>
            <h1 className="font-serif text-xl font-bold text-[#0F172A]">{title}</h1>
            <p className="text-xs text-[#64748B]">{subtitle}</p>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        {!otpStep && (
          <div className="mt-5">
            <a
              href={`/api/auth/google?subPortal=${portal}&returnTo=${encodeURIComponent("/" + portal)}`}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#111827] shadow-xs transition hover:bg-[#F8FAFC]"
            >
              <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z" />
                <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z" />
                <path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z" />
                <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
              </svg>
              Continue with Google / VGMF SSO
            </a>
            <div className="mt-3 flex items-center gap-2 text-[11px] uppercase tracking-wider text-[#94A3B8]">
              <span className="h-px flex-1 bg-[#E2E8F0]" />
              or use portal login
              <span className="h-px flex-1 bg-[#E2E8F0]" />
            </div>
          </div>
        )}

        {!otpStep ? (
          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#0F172A]">Email or User ID</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter registered email or ID"
                  autoComplete="username"
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white py-2.5 pl-9 pr-3 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#0F172A]">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white py-2.5 pl-9 pr-3 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#0D5C4D] disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign In to Portal"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
            <div className="rounded-xl border border-[#D1E7E0] bg-[#ECFDF5] px-3.5 py-2.5 text-xs text-[#0D5C4D]">
              <p className="font-bold flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4" /> Two-Step Verification
              </p>
              <p className="mt-0.5">{otpHint}</p>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setOtpChannel("email")}
                className={`flex-1 rounded-lg border py-1.5 text-xs font-bold ${
                  otpChannel === "email"
                    ? "border-[#0F766E] bg-[#0F766E] text-white"
                    : "border-[#CBD5E1] bg-white text-[#475569]"
                }`}
              >
                Email OTP
              </button>
              <button
                type="button"
                onClick={() => setOtpChannel("phone")}
                className={`flex-1 rounded-lg border py-1.5 text-xs font-bold ${
                  otpChannel === "phone"
                    ? "border-[#0F766E] bg-[#0F766E] text-white"
                    : "border-[#CBD5E1] bg-white text-[#475569]"
                }`}
              >
                Phone OTP
              </button>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#0F172A]">Enter 6-Digit OTP</label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="text"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="Enter OTP code"
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white py-2.5 pl-9 pr-3 text-sm tracking-widest text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#0D5C4D] disabled:opacity-60"
            >
              {loading ? "Verifying..." : "Verify & Continue"}
            </button>

            <button
              type="button"
              onClick={() => { setOtpStep(false); setOtpCode(""); }}
              className="w-full text-center text-xs font-semibold text-[#0F766E] hover:underline"
            >
              ← Back to Sign In
            </button>
          </form>
        )}

        <div className="mt-6 flex items-center justify-between border-t border-[#E2E8F0] pt-4 text-xs text-[#64748B]">
          <Link href="/" className="font-semibold text-[#0F766E] hover:underline">
            ← Main Seminar Website
          </Link>
          <span>Next.js Portal</span>
        </div>
      </div>
    </div>
  );
}
