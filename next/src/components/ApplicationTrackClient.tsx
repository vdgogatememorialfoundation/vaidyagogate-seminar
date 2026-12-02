"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Award, Calendar, FileText, LayoutDashboard, Loader2, LogIn, ShieldCheck } from "lucide-react";
import { readDoctorUser, type DoctorUser } from "@/lib/seminar-api";
import VgmfVerticalPipeline, {
  buildCaseAppStages,
  buildSeminarAppStages,
} from "@/components/tracking/VgmfVerticalPipeline";

export default function ApplicationTrackClient() {
  const [user, setUser] = useState<DoctorUser | null>(null);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [seminarApps, setSeminarApps] = useState<any[]>([]);
  const [caseApps, setCaseApps] = useState<any[]>([]);

  useEffect(() => {
    const u = readDoctorUser();
    setUser(u);
    setReady(true);
    if (!u) return;

    const uid = Number(u.id || u.user_id || 0);
    if (!uid) return;
    setLoading(true);
    Promise.all([
      fetch(`/api/doctor/applications/${uid}`, { credentials: "include" }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
      fetch(`/api/doctor/case/applications/${uid}`, { credentials: "include" }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
    ])
      .then(([sApps, cApps]) => {
        setSeminarApps(Array.isArray(sApps) ? sApps : sApps?.applications || []);
        setCaseApps(Array.isArray(cApps) ? cApps : cApps?.applications || cApps?.submissions || []);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="min-h-screen bg-[#F8FAFC] pb-20">
      <section className="border-b border-slate-200/80 bg-gradient-to-br from-white via-[#F8FAFC] to-[#EFF6FF] py-12 text-ink">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-burgundy/20 bg-burgundy/5 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-burgundy">
            <ShieldCheck className="h-3.5 w-3.5" /> Live Application Tracking
          </span>
          <h1 className="mt-4 font-serif text-3xl font-bold text-ink sm:text-5xl">
            My Seminar &amp; Case Application Tracker
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Step-by-step live progress for all your registered seminars and clinical case presentations.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pt-10 sm:px-6">
        {!ready || loading ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white p-14 shadow-xs">
            <Loader2 className="h-7 w-7 animate-spin text-burgundy" />
            <p className="mt-3 text-sm font-semibold text-slate-600">Loading your applications…</p>
          </div>
        ) : !user ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-xs">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFF6FF] text-burgundy">
              <LogIn className="h-7 w-7" />
            </div>
            <h2 className="mt-4 font-serif text-2xl font-bold text-ink">Sign In to View Your Applications</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              Sign in with your VGMF Doctor account to automatically see live tracking pipelines for all your seminar and case presentation applications.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/login?returnTo=/track-application"
                className="inline-flex items-center gap-2 rounded-full bg-burgundy px-6 py-3 text-xs font-bold text-white hover:bg-burgundy-dark"
              >
                <LogIn className="h-4 w-4" /> Sign In to Track Applications
              </Link>
              <Link
                href="/doctor"
                className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-6 py-3 text-xs font-bold text-ink hover:border-burgundy"
              >
                <LayoutDashboard className="h-4 w-4 text-burgundy" /> Doctor Portal
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-10">
            {/* Seminar Applications */}
            <div>
              <div className="flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 font-serif text-2xl font-bold text-ink">
                  <Calendar className="h-5 w-5 text-burgundy" /> Seminar Applications ({seminarApps.length})
                </h2>
                <Link href="/doctor?tab=applications" className="text-xs font-bold text-burgundy hover:underline">
                  Open in Doctor Portal →
                </Link>
              </div>

              {seminarApps.length === 0 ? (
                <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  You have no seminar applications yet.
                </div>
              ) : (
                <div className="mt-4 space-y-5">
                  {seminarApps.map((app: any) => {
                    const { stages, failed } = buildSeminarAppStages(app);
                    return (
                      <div key={app.id || app.application_no} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
                        <div className="mb-4 flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-4">
                          <div>
                            <span className="font-mono text-xs font-bold text-burgundy">
                              App #{app.application_no || app.id}
                            </span>
                            <h3 className="mt-0.5 font-serif text-xl font-bold text-ink">
                              {app.seminar_title || app.title || "VGMF National Seminar"}
                            </h3>
                          </div>
                          {String(app.status || "").toLowerCase() === "certificate_issued" && (
                            <Link
                              href="/doctor?tab=certificate"
                              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                            >
                              <Award className="h-3.5 w-3.5" /> View Certificate
                            </Link>
                          )}
                        </div>
                        <VgmfVerticalPipeline stages={stages} failed={failed} />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Case Presentation Applications */}
            <div>
              <div className="flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 font-serif text-2xl font-bold text-ink">
                  <FileText className="h-5 w-5 text-burgundy" /> Case Presentation Applications ({caseApps.length})
                </h2>
                <Link href="/doctor?tab=case-track" className="text-xs font-bold text-burgundy hover:underline">
                  Open Case Portal →
                </Link>
              </div>

              {caseApps.length === 0 ? (
                <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  You have not submitted any clinical case presentations yet.
                </div>
              ) : (
                <div className="mt-4 space-y-5">
                  {caseApps.map((c: any) => {
                    const { stages, failed } = buildCaseAppStages(c);
                    return (
                      <div key={c.id} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
                        <div className="mb-4 border-b border-slate-100 pb-4">
                          <span className="font-mono text-xs font-bold text-burgundy">
                            Case #{c.id} · {c.program_title || "Case Presentation Competition"}
                          </span>
                          <h3 className="mt-0.5 font-serif text-xl font-bold text-ink">
                            {c.title || c.case_title || `Case Submission #${c.id}`}
                          </h3>
                        </div>
                        <VgmfVerticalPipeline stages={stages} failed={failed} />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
