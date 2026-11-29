"use client";

import { useState } from "react";
import { Award, CheckCircle2, Search, ShieldCheck, XCircle, Loader2 } from "lucide-react";

export default function VerifyCertificatePage() {
  const [certId, setCertId] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState("");

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    const id = certId.trim();
    if (!id) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch(`/api/public/certificates/verify/${encodeURIComponent(id)}`);
      const data = await res.json();
      if (!res.ok || data.valid === false || data.error) {
        setError(data.error || data.message || "No matching certificate found for this ID.");
      } else {
        setResult(data.certificate || data);
      }
    } catch {
      setError("Unable to reach verification server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#FBF8F1] pb-20">
      <section className="border-b border-slate-200/80 bg-gradient-to-br from-white via-[#FBF8F1] to-[#EFF6FF] py-12 text-ink">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-burgundy/20 bg-burgundy/5 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-burgundy">
            <ShieldCheck className="h-3.5 w-3.5" /> Official VGMF Registry
          </span>
          <h1 className="mt-4 font-serif text-3xl font-bold sm:text-5xl">Verify Seminar Certificate</h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-slate-600 sm:text-base">
            Enter a VGMF Participant, Volunteer, or Case Presentation Certificate ID to instantly verify its authenticity.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-2xl px-4 pt-10 sm:px-6">
        <form onSubmit={handleVerify} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
            Certificate ID or Verification Code
          </label>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={certId}
                onChange={(e) => setCertId(e.target.value)}
                placeholder="e.g. 983169426197 or VGMF-CERT-..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pl-10 pr-4 text-base text-ink outline-none transition focus:border-burgundy focus:bg-white"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !certId.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-burgundy px-6 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-burgundy-dark disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
              Verify Now
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-800">
            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <div>
              <p className="font-bold">Verification Failed</p>
              <p className="mt-0.5 text-sm">{error}</p>
            </div>
          </div>
        )}

        {result && (
          <div className="mt-6 overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm">
            <div className="flex items-center gap-3 bg-emerald-600 px-6 py-4 text-white">
              <CheckCircle2 className="h-6 w-6 shrink-0" />
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-emerald-100">Authentic VGMF Record</p>
                <h2 className="font-serif text-xl font-bold">Certificate Verified</h2>
              </div>
            </div>
            <div className="grid gap-4 p-6 sm:grid-cols-2">
              <div>
                <p className="text-xs font-bold uppercase text-slate-400">Recipient Name</p>
                <p className="mt-1 font-serif text-lg font-bold text-ink">
                  {result.display_name || result.recipient_name || result.name || "Verified Delegate"}
                </p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-slate-400">Certificate ID</p>
                <p className="mt-1 font-mono text-sm font-bold text-burgundy">
                  {result.certificate_id_string || result.certificate_id || certId}
                </p>
              </div>
              {result.seminar_title && (
                <div>
                  <p className="text-xs font-bold uppercase text-slate-400">Seminar / Event</p>
                  <p className="mt-1 text-sm font-semibold text-ink">{result.seminar_title}</p>
                </div>
              )}
              {(result.certificate_type || result.kind) && (
                <div>
                  <p className="text-xs font-bold uppercase text-slate-400">Category</p>
                  <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-burgundy/10 px-3 py-0.5 text-xs font-bold capitalize text-burgundy">
                    <Award className="h-3.5 w-3.5" /> {result.certificate_type || result.kind}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
