"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2, Home, Loader2, QrCode, RefreshCw, ScanLine, Search, XCircle } from "lucide-react";

export default function ScannerPortalPage() {
  const [seminars, setSeminars] = useState<any[]>([]);
  const [seminarId, setSeminarId] = useState("");
  const [ticketInput, setTicketInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    fetch("/api/scanner/checkin-seminars", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => {
        const list = Array.isArray(d) ? d : d?.seminars || [];
        setSeminars(list);
        if (list[0]?.id) setSeminarId(String(list[0].id));
      })
      .catch(() => {});
  }, []);

  async function handleVerifyOrMark(action: "verify" | "mark") {
    const code = ticketInput.trim();
    if (!code) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      if (action === "verify") {
        const res = await fetch(`/api/scanner/verify?ticketId=${encodeURIComponent(code)}&seminarId=${encodeURIComponent(seminarId)}`, {
          credentials: "include",
        });
        const data = await res.json();
        if (!res.ok || data.error) throw new Error(data.error || "Ticket not found");
        setResult({ mode: "Verified", ...data });
      } else {
        const res = await fetch("/api/scanner/mark", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            ticketId: code,
            ticket_id_string: code,
            qrData: code,
            seminarId: seminarId ? Number(seminarId) : undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok || data.error) throw new Error(data.error || "Check-in failed");
        const entry = { mode: "Checked In", code, time: new Date().toLocaleTimeString(), ...data };
        setResult(entry);
        setHistory((prev) => [entry, ...prev].slice(0, 20));
        setTicketInput("");
      }
    } catch (err: any) {
      setError(err.message || "Scan failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <header className="border-b border-slate-200 bg-white px-4 py-3.5 sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-burgundy text-white">
              <ScanLine className="h-5 w-5" />
            </span>
            <div>
              <h1 className="font-serif text-lg font-bold text-ink">Gate QR Scanner Portal</h1>
              <p className="text-xs text-slate-500">Instant Participant, Volunteer & Book-Order Verification</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/portals" className="rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-bold text-slate-700">
              Portals
            </Link>
            <Link href="/" className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-bold text-slate-700">
              <Home className="h-3.5 w-3.5" /> Site
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-600">Active Check-In Seminar</label>
              <select
                value={seminarId}
                onChange={(e) => setSeminarId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-ink"
              >
                {seminars.length === 0 && <option value="">Default Active Seminar</option>}
                {seminars.map((s: any) => (
                  <option key={s.id} value={s.id}>{s.title}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Scan / Enter Ticket ID or QR Payload</label>
              <div className="relative mt-1">
                <QrCode className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={ticketInput}
                  onChange={(e) => setTicketInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleVerifyOrMark("mark")}
                  placeholder="e.g. VOL_955363494916 or TKT_..."
                  autoFocus
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-4 text-sm font-mono text-ink outline-none focus:border-burgundy focus:bg-white"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={loading || !ticketInput.trim()}
              onClick={() => handleVerifyOrMark("mark")}
              className="inline-flex items-center gap-2 rounded-xl bg-burgundy px-5 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-burgundy-dark disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              Mark Check-In Now
            </button>
            <button
              type="button"
              disabled={loading || !ticketInput.trim()}
              onClick={() => handleVerifyOrMark("verify")}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-ink hover:border-burgundy"
            >
              <Search className="h-4 w-4" /> Verify Only
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800">
            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
            <div className="flex items-center gap-2 text-emerald-800">
              <CheckCircle2 className="h-5 w-5" />
              <h2 className="font-serif text-lg font-bold">{result.mode}: {result.message || "Success"}</h2>
            </div>
            <pre className="mt-3 overflow-x-auto rounded-xl bg-white p-3 text-xs text-slate-700 border border-emerald-200/70">
              {JSON.stringify(result, null, 2)}
            </pre>
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-base font-bold text-ink">Recent Session Scans ({history.length})</h3>
            <button type="button" onClick={() => setHistory([])} className="text-xs font-bold text-slate-500 hover:text-blue-700">
              <RefreshCw className="inline h-3.5 w-3.5 mr-1" /> Clear Log
            </button>
          </div>
          {history.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">Scanned tickets will appear here in real time.</p>
          ) : (
            <div className="mt-3 space-y-2">
              {history.map((h, i) => (
                <div key={i} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-2.5 text-xs">
                  <span className="font-mono font-bold text-burgundy">{h.code}</span>
                  <span className="font-semibold text-emerald-700">{h.message || "Checked In"}</span>
                  <span className="text-slate-400">{h.time}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
