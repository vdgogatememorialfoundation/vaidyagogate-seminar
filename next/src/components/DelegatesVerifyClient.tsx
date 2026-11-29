"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Lock,
  Search,
  ShieldCheck,
  Users,
  XCircle,
  Loader2,
  Award,
  Sparkles,
} from "lucide-react";

interface DirectorySeminar {
  id: number | string;
  title: string;
}

interface ParticipantRow {
  applicationNo?: string;
  name?: string;
  displayName?: string;
  city?: string;
  status?: string;
  paid?: boolean | number | string;
  isVolunteer?: boolean;
}

function statusMeta(status?: string) {
  const s = String(status || "").toLowerCase();
  if (/approv|confirm|admit|check|issu|complet|paid/.test(s)) {
    return { label: status || "Confirmed", color: "bg-emerald-50 text-emerald-700 border-emerald-200", ok: true };
  }
  if (/reject|cancel|declin/.test(s)) {
    return { label: status || "Cancelled", color: "bg-red-50 text-red-700 border-red-200", ok: false };
  }
  return { label: status || "Registered", color: "bg-amber-50 text-amber-700 border-amber-200", ok: null };
}

export default function DelegatesVerifyClient() {
  const [seminars, setSeminars] = useState<DirectorySeminar[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);
  const [selectedId, setSelectedId] = useState<string>("");
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const [seminarTitle, setSeminarTitle] = useState("");
  const [results, setResults] = useState<ParticipantRow[] | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetch("/api/public/participant-directories", { cache: "no-store" });
        const data = await res.json();
        const rows = Array.isArray(data) ? data : [];
        if (mounted) {
          setSeminars(rows);
          if (rows.length === 1) {
            setSelectedId(String(rows[0].id));
          }
        }
      } catch {
        if (mounted) setSeminars([]);
      } finally {
        if (mounted) setLoadingInit(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  async function handleSearch(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!selectedId) {
      setError("Please select a seminar first.");
      return;
    }
    setError("");
    setSearching(true);
    try {
      const res = await fetch(`/api/public/participants/${encodeURIComponent(selectedId)}?q=${encodeURIComponent(query.trim())}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Participant list is not available for this seminar.");
        setResults(null);
        return;
      }
      setSeminarTitle(data?.seminarTitle || "");
      setResults(Array.isArray(data?.participants) ? data.participants : []);
    } catch {
      setError("Network error while verifying delegate registration. Please try again.");
      setResults(null);
    } finally {
      setSearching(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#FBF8F1] pb-20">
      {/* Header */}
      <section className="border-b border-slate-200/80 bg-gradient-to-br from-white via-[#FBF8F1] to-[#EFF6FF] py-12 text-ink">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-burgundy/20 bg-burgundy/5 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-burgundy">
            <ShieldCheck className="h-3.5 w-3.5" /> Official Delegate Registry
          </span>
          <h1 className="mt-4 font-serif text-3xl font-bold text-ink sm:text-5xl">
            Participant Verification
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Official public directory of admitted delegates and volunteers with confirmed event registration.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pt-10 sm:px-6">
        {loadingInit ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white p-14 text-center shadow-xs">
            <Loader2 className="h-8 w-8 animate-spin text-burgundy" />
            <p className="mt-3 text-sm font-semibold text-slate-600">Loading active seminar directories…</p>
          </div>
        ) : seminars.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-xs">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFF6FF] text-burgundy">
              <Lock className="h-7 w-7" />
            </div>
            <h2 className="mt-4 font-serif text-2xl font-bold text-ink">Verification Not Open Yet</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              Participant verification is not available at this time. Please check again later or sign in to the Doctor Portal to view your registration status.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/doctor"
                className="inline-flex items-center gap-2 rounded-full bg-burgundy px-5 py-2.5 text-xs font-bold text-white transition hover:bg-burgundy-dark"
              >
                <Users className="h-4 w-4" /> Open Doctor Portal
              </Link>
              <Link
                href="/verify"
                className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-2.5 text-xs font-bold text-ink transition hover:border-burgundy"
              >
                <Award className="h-4 w-4 text-burgundy" /> Verify Certificate
              </Link>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            <form onSubmit={handleSearch} className="grid gap-4 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <label htmlFor="verify-seminar" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Seminar
                </label>
                <select
                  id="verify-seminar"
                  value={selectedId}
                  onChange={(e) => setSelectedId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#FBF8F1] px-3.5 py-2.5 text-sm font-medium text-ink outline-none transition focus:border-burgundy focus:bg-white"
                >
                  <option value="">— Select seminar —</option>
                  {seminars.map((s) => (
                    <option key={s.id} value={String(s.id)}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-5">
                <label htmlFor="verify-query" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Search Delegate
                </label>
                <input
                  id="verify-query"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Application no., name, or portal ID"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#FBF8F1] px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-burgundy focus:bg-white"
                />
              </div>

              <div className="flex items-end sm:col-span-2">
                <button
                  type="submit"
                  disabled={searching}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-burgundy px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-burgundy-dark disabled:opacity-60"
                >
                  {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                  Search
                </button>
              </div>
            </form>

            {error && (
              <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                {error}
              </div>
            )}

            {results !== null && (
              <div className="mt-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <p className="text-sm font-bold text-ink">
                    {results.length} result{results.length === 1 ? "" : "s"}
                    {seminarTitle ? ` — ${seminarTitle}` : ""}
                  </p>
                  <p className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                    <Sparkles className="h-3.5 w-3.5 text-burgundy" />
                    Names marked with <strong className="text-ink">*name*</strong> are seminar volunteers.
                  </p>
                </div>

                {results.length === 0 ? (
                  <p className="py-10 text-center text-sm text-slate-500">
                    No matching admitted delegates found. Try a different application number, name, or leave search blank to view all.
                  </p>
                ) : (
                  <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-[#0B1F3A] text-xs uppercase tracking-wider text-white">
                        <tr>
                          <th className="px-4 py-3 font-bold">Application</th>
                          <th className="px-4 py-3 font-bold">Delegate Name</th>
                          <th className="px-4 py-3 font-bold">City</th>
                          <th className="px-4 py-3 font-bold">Status</th>
                          <th className="px-4 py-3 font-bold">Payment</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {results.map((r, i) => {
                          const st = statusMeta(r.status);
                          const cleanName = String(r.displayName || r.name || "").replace(/^\*|\*$/g, "").trim();
                          const isPaid = Boolean(r.paid) || r.isVolunteer;
                          return (
                            <tr key={(r.applicationNo || "") + i} className="hover:bg-[#EFF6FF]/40">
                              <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-bold text-burgundy">
                                {r.applicationNo || "—"}
                              </td>
                              <td className="px-4 py-3 font-semibold text-ink">
                                {r.isVolunteer ? (
                                  <span className="inline-flex items-center gap-1.5">
                                    <span>*{cleanName}*</span>
                                    <span className="rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-bold uppercase text-burgundy">
                                      Volunteer
                                    </span>
                                  </span>
                                ) : (
                                  cleanName || "—"
                                )}
                              </td>
                              <td className="px-4 py-3 text-slate-600">{r.city || "—"}</td>
                              <td className="whitespace-nowrap px-4 py-3">
                                <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${st.color}`}>
                                  {st.ok === true ? (
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                  ) : st.ok === false ? (
                                    <XCircle className="h-3.5 w-3.5" />
                                  ) : (
                                    <Clock className="h-3.5 w-3.5" />
                                  )}
                                  {st.label}
                                </span>
                              </td>
                              <td className="whitespace-nowrap px-4 py-3 text-xs font-bold">
                                {r.isVolunteer ? (
                                  <span className="text-burgundy">Volunteer</span>
                                ) : isPaid ? (
                                  <span className="text-emerald-700">Paid / Confirmed</span>
                                ) : (
                                  <span className="text-amber-700">Pending</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
