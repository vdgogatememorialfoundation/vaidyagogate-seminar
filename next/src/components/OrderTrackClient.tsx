"use client";

import Link from "next/link";
import { useState } from "react";
import { Loader2, Package, Search, Truck } from "lucide-react";

export default function OrderTrackClient({ title, subtitle }: { title: string; subtitle: string }) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState("");

  async function handleTrack(e: React.FormEvent) {
    e.preventDefault();
    const q = code.trim();
    if (!q) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch(`/api/public/book-orders/track/${encodeURIComponent(q)}`).catch(() => null);
      if (res && res.ok) {
        setResult(await res.json());
      } else {
        setError("Order not found in public tracker. Sign in to the Doctor Portal to view all your book & seminar orders.");
      }
    } catch {
      setError("Could not reach tracking server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#FBF8F1] pb-20">
      <section className="border-b border-slate-200/80 bg-gradient-to-br from-white via-[#FBF8F1] to-[#EFF6FF] py-12 text-ink">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-burgundy/20 bg-burgundy/5 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-burgundy">
            <Truck className="h-3.5 w-3.5" /> Live Order Tracking
          </span>
          <h1 className="mt-4 font-serif text-3xl font-bold sm:text-4xl">{title}</h1>
          <p className="mt-2 text-sm text-slate-600">{subtitle}</p>
        </div>
      </section>
      <section className="mx-auto max-w-2xl px-4 pt-10 sm:px-6">
        <form onSubmit={handleTrack} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <label className="block text-xs font-bold uppercase text-slate-500">Order Code / Tracking ID</label>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Enter order code or AWB..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pl-10 pr-4 text-sm text-ink outline-none focus:border-burgundy focus:bg-white"
              />
            </div>
            <button type="submit" disabled={loading || !code.trim()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-burgundy px-6 py-3 text-sm font-bold text-white disabled:opacity-50">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Package className="h-4 w-4" />} Track
            </button>
          </div>
        </form>
        {error && (
          <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-semibold text-amber-900">
            {error}{" "}
            <Link href="/doctor?tab=books" className="underline text-burgundy">Open Doctor Book Orders →</Link>
          </div>
        )}
        {result && (
          <pre className="mt-5 overflow-x-auto rounded-2xl border border-emerald-200 bg-white p-5 text-xs text-slate-700 shadow-xs">
            {JSON.stringify(result, null, 2)}
          </pre>
        )}
      </section>
    </main>
  );
}
