"use client";

import Link from "next/link";
import { useState } from "react";
import { Award, KeyRound, Loader2, LogIn } from "lucide-react";

interface Props {
  title: string;
  subtitle: string;
  portalKey: string;
  onSuccess: (user: any) => void;
  showGoogleSso?: boolean;
  returnTo?: string;
}

export default function PortalLoginCard({
  title,
  subtitle,
  portalKey,
  onSuccess,
  showGoogleSso = false,
  returnTo = "/doctor",
}: Props) {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: identifier.trim(),
          identifier: identifier.trim(),
          username: identifier.trim(),
          password,
          portal: portalKey,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || data.message || "Invalid credentials");
      }
      const u = data.user || data;
      try {
        window.localStorage.setItem(`vgmf_${portalKey}_user`, JSON.stringify(u));
        if (portalKey === "doctor") {
          window.localStorage.setItem("doctorUser", JSON.stringify(u));
          window.localStorage.setItem("user", JSON.stringify(u));
          window.localStorage.setItem("seminar_doctor_user", JSON.stringify({ ...u, login_at: u.login_at || new Date().toISOString() }));
        }
      } catch {}
      onSuccess(u);
    } catch (err: any) {
      setError(err.message || "Sign in failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FBF8F1] px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
        <div className="flex items-center gap-3">
          <img src="/api/branding/logo/file" alt="VGMF Logo" className="h-12 w-12 rounded-2xl border border-slate-200 bg-white object-contain p-1 shadow-xs" />
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-gold">VGMF Seminar Platform</p>
            <h1 className="font-serif text-xl font-bold text-ink">{title}</h1>
          </div>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-slate-600">{subtitle}</p>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-slate-600">Email / Portal ID / Phone</label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Enter email or portal ID"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-ink outline-none focus:border-burgundy focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-ink outline-none focus:border-burgundy focus:bg-white"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-burgundy px-4 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-burgundy-dark disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
            Sign In to {title}
          </button>
        </form>

        {showGoogleSso && (
          <a
            href={`/api/auth/google?subPortal=${portalKey}&returnTo=${encodeURIComponent(returnTo)}`}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-ink transition hover:border-burgundy hover:text-burgundy"
          >
            <KeyRound className="h-3.5 w-3.5" /> Continue with Google / VGMF SSO
          </a>
        )}

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs">
          <Link href="/" className="font-semibold text-slate-500 hover:text-burgundy">
            ← Seminar Website
          </Link>
          <Link href="/portals" className="font-semibold text-burgundy hover:underline">
            All Portals
          </Link>
        </div>
      </div>
    </div>
  );
}
