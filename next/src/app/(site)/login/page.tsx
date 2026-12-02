"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { KeyRound, Loader2, LogIn, UserPlus } from "lucide-react";
import { saveDoctorUser } from "@/lib/seminar-api";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [okMsg, setOkMsg] = useState("");

  // Sign In fields
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [otpMode, setOtpMode] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpToken, setOtpToken] = useState("");
  const [otpBusy, setOtpBusy] = useState(false);

  async function sendEmailOtp() {
    const em = identifier.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return setError("Enter your registered email to get a sign-in code.");
    setOtpBusy(true);
    setError("");
    try {
      const pc = await fetch("/api/auth/login-otp/precheck", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: em }) }).then((r) => r.json()).catch(() => ({}));
      if (pc.needsSignup) throw new Error(pc.message || "No account with this email. Please create an account first.");
      const res = await fetch("/api/auth/login-otp/send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: em, channel: "email" }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.error) throw new Error(data.error || "Could not send the code.");
      setOtpSent(true);
      setOtpToken("");
      setOkMsg("A sign-in code has been sent to your email.");
    } catch (err: any) {
      setError(err.message || "Could not send the code.");
    } finally {
      setOtpBusy(false);
    }
  }

  async function verifyEmailOtp() {
    setOtpBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login-otp/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: identifier.trim().toLowerCase(), channel: "email", code: otpCode.trim() }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.token) throw new Error(data.error || "Invalid code.");
      setOtpToken(data.token);
      setOkMsg("Email verified. Tap Sign In.");
    } catch (err: any) {
      setError(err.message || "Invalid code.");
    } finally {
      setOtpBusy(false);
    }
  }

  // Sign Up fields
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [signupPassword, setSignupPassword] = useState("");

  useEffect(() => {
    if (searchParams.get("mode") === "signup") setMode("signup");
    else setMode("signin");
  }, [searchParams]);

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      if (otpMode && !otpToken) throw new Error("Send and verify the email code first.");
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(
          otpMode
            ? { email: identifier.trim().toLowerCase(), password: "", portal: "doctor", emailOtpOnly: true, emailOtpToken: otpToken }
            : { email: identifier.trim(), identifier: identifier.trim(), password, portal: "doctor" }
        ),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 403 && data.needsEmailVerification) throw new Error(data.error || data.message || "Please verify your email first. Check your inbox for the verification link.");
      if (!res.ok || data.error) throw new Error(data.error || data.message || "Invalid credentials");
      const u = data.user || data;
      saveDoctorUser(u);
      router.push("/doctor");
    } catch (err: any) {
      setError(err.message || "Sign in failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setOkMsg("");
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password: signupPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.error) throw new Error(data.error || data.message || "Could not create account");
      if (data.user && (data.user.id || data.user.user_id)) {
        saveDoctorUser(data.user);
        router.push("/doctor");
      } else {
        setOkMsg(data.message || "Account created! Please check your email to verify or sign in now.");
        setMode("signin");
        setIdentifier(email.trim());
      }
    } catch (err: any) {
      setError(err.message || "Sign up failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-[82vh] items-center justify-center bg-[#FBF8F1] px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
        <div className="flex items-center gap-3">
          <img
            src="/api/branding/logo/file"
            alt="VGMF Logo"
            className="h-11 w-11 rounded-2xl border border-slate-200 bg-white object-contain p-1"
          />
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-gold">VGMF Seminar Portal</p>
            <h1 className="font-serif text-xl font-bold text-ink">
              {mode === "signin" ? "Doctor Sign In" : "Create Doctor Account"}
            </h1>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="mt-5 grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => { setMode("signin"); setError(""); }}
            className={`rounded-lg py-2 transition ${mode === "signin" ? "bg-burgundy text-white shadow-xs" : "text-slate-600 hover:text-ink"}`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setMode("signup"); setError(""); }}
            className={`rounded-lg py-2 transition ${mode === "signup" ? "bg-burgundy text-white shadow-xs" : "text-slate-600 hover:text-ink"}`}
          >
            Sign Up
          </button>
        </div>

        {error && <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">{error}</div>}
        {okMsg && <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">{okMsg}</div>}

        {mode === "signin" ? (
          <form onSubmit={handleSignIn} className="mt-5 space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-600">Email / Portal ID / Phone</label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="doctor@example.com"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-ink outline-none focus:border-burgundy focus:bg-white"
              />
            </div>
            <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-bold">
              {[{ v: false, l: "Password" }, { v: true, l: "Email code (OTP)" }].map((o) => (
                <button key={o.l} type="button" onClick={() => { setOtpMode(o.v); setError(""); setOkMsg(""); }} className={`flex-1 rounded-lg px-3 py-2 ${otpMode === o.v ? "bg-white text-burgundy shadow-xs" : "text-slate-500"}`}>
                  {o.l}
                </button>
              ))}
            </div>
            {otpMode ? (
              <div className="space-y-2">
                <button type="button" disabled={otpBusy} onClick={sendEmailOtp} className="w-full rounded-xl border border-burgundy px-4 py-2.5 text-sm font-bold text-burgundy disabled:opacity-50">
                  {otpSent ? "Resend code" : "Send code to email"}
                </button>
                {otpSent && (
                  <div className="flex gap-2">
                    <input inputMode="numeric" value={otpCode} onChange={(e) => setOtpCode(e.target.value)} placeholder="6-digit code" className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-ink outline-none focus:border-burgundy focus:bg-white" />
                    <button type="button" disabled={otpBusy || !otpCode.trim()} onClick={verifyEmailOtp} className="rounded-xl bg-ink px-4 text-sm font-bold text-white disabled:opacity-50">
                      {otpToken ? "Verified" : "Verify"}
                    </button>
                  </div>
                )}
              </div>
            ) : (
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
            )}
            <div className="-mt-1 text-right">
              <button
                type="button"
                onClick={async () => {
                  setError("");
                  setOkMsg("");
                  const em = identifier.trim();
                  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) {
                    setError("Enter your registered email above, then tap Forgot password.");
                    return;
                  }
                  try {
                    const r = await fetch("/api/auth/forgot-password", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ email: em, returnTo: "/doctor" }),
                    });
                    const d = await r.json().catch(() => ({}));
                    if (!r.ok) throw new Error(d?.error || "Could not send the reset link.");
                    setOkMsg(d?.message || "Check your email and WhatsApp for the reset link.");
                  } catch (err: any) {
                    setError(err?.message || "Could not send the reset link.");
                  }
                }}
                className="text-xs font-bold text-burgundy hover:underline"
              >
                Forgot password?
              </button>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-burgundy px-4 py-3 text-sm font-bold text-white shadow-xs hover:bg-burgundy-dark disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />} Sign In
            </button>
          </form>
        ) : (
          <form onSubmit={handleSignUp} className="mt-5 space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-bold text-slate-600">First Name</label>
                <input type="text" required value={firstName} onChange={(e) => setFirstName(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600">Last Name</label>
                <input type="text" required value={lastName} onChange={(e) => setLastName(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Email</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Mobile Number</label>
              <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Password</label>
              <input type="password" required minLength={6} value={signupPassword} onChange={(e) => setSignupPassword(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm" />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-burgundy px-4 py-3 text-sm font-bold text-white shadow-xs hover:bg-burgundy-dark disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />} Create Account
            </button>
          </form>
        )}

        <div className="my-4 flex items-center gap-2 text-[11px] font-semibold text-slate-400">
          <span className="h-px flex-1 bg-slate-200" /> OR <span className="h-px flex-1 bg-slate-200" />
        </div>

        <a
          href="/api/auth/google?subPortal=doctor&returnTo=%2Fdoctor"
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-ink transition hover:border-burgundy hover:text-burgundy"
        >
          <KeyRound className="h-3.5 w-3.5 text-burgundy" /> Continue with Google / VGMF SSO
        </a>

        <div className="mt-4 text-center text-xs">
          <Link href="/" className="font-semibold text-slate-500 hover:text-burgundy">← Back to Seminar Website</Link>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm text-slate-500">Loading...</div>}>
      <LoginFormInner />
    </Suspense>
  );
}
