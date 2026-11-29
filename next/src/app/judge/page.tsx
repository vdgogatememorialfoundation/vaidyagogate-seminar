"use client";

import { useCallback, useEffect, useState } from "react";
import { Award, CheckCircle2, ClipboardCheck, Clock, ExternalLink, FileText, LayoutDashboard, Loader2, Scale, Star, Trophy, User } from "lucide-react";
import PortalLoginCard from "@/components/PortalLoginCard";
import PortalSidebarLayout, { type SidebarNavGroup } from "@/components/PortalSidebarLayout";

export default function JudgePortalPage() {
  const [user, setUser] = useState<any>(null);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState("overview");
  const [criteria, setCriteria] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [remarks, setRemarks] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("vgmf_judge_user") || window.localStorage.getItem("judgeUser");
      if (raw) setUser(JSON.parse(raw));
    } catch {}
    setReady(true);
  }, []);

  const loadData = useCallback(async (uid: number) => {
    setLoading(true);
    try {
      const [cRes, sRes, aRes] = await Promise.all([
        fetch("/api/judge/case/criteria", { credentials: "include" }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
        fetch(`/api/judge/case/submissions/${uid}`, { credentials: "include" }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
        fetch("/api/judge/abstracts", { credentials: "include" }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
      ]);
      setCriteria(Array.isArray(cRes) ? cRes : cRes?.criteria || []);
      setSubmissions(Array.isArray(sRes) && sRes.length ? sRes : Array.isArray(sRes?.submissions) ? sRes.submissions : Array.isArray(aRes) ? aRes : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (user?.id || user?.user_id) loadData(Number(user.id || user.user_id)); }, [user, loadData]);

  async function submitScore(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || !user) return;
    setSaving(true);
    setMsg("");
    try {
      const judgeId = Number(user.id || user.user_id);
      const total = Object.values(scores).reduce((a, b) => a + Number(b || 0), 0);
      const res = await fetch("/api/judge/case/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ judgeUserId: judgeId, judge_id: judgeId, submissionId: selected.id || selected.submission_id, submission_id: selected.id || selected.submission_id, scores, totalScore: total, remarks }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "Failed to save score");
      setMsg("Evaluation saved successfully.");
      setSelected(null);
      loadData(judgeId);
    } catch (err: any) {
      setMsg(err.message || "Error saving score");
    } finally {
      setSaving(false);
    }
  }

  function logout() {
    ["vgmf_judge_user", "judgeUser"].forEach((k) => window.localStorage.removeItem(k));
    setUser(null);
  }

  if (!ready) return null;
  if (!user) return <PortalLoginCard title="Judge Evaluation Portal" subtitle="Sign in with your assigned Judge credentials to review clinical case presentations and submit evaluation scores." portalKey="judge" onSuccess={(u) => setUser(u)} />;

  const uid = Number(user.id || user.user_id);
  const isScored = (s: any) => Boolean(s.scored || s.judge_score != null || s.total_score != null);
  const pendingList = submissions.filter((s) => !isScored(s));
  const scoredList = submissions.filter((s) => isScored(s));
  const rankedList = [...scoredList].sort((a, b) => Number(b.total_score ?? b.judge_score ?? 0) - Number(a.total_score ?? a.judge_score ?? 0));

  const groups: SidebarNavGroup[] = [{
    group: "Jury Evaluation",
    items: [
      { id: "overview", label: "Overview", icon: LayoutDashboard },
      { id: "all", label: "All Assigned Cases", icon: FileText, badge: submissions.length },
      { id: "pending", label: "Pending Review", icon: Clock, badge: pendingList.length },
      { id: "scored", label: "Evaluated Cases", icon: CheckCircle2, badge: scoredList.length },
      { id: "leaderboard", label: "Top Ranked / Scores", icon: Trophy },
      { id: "rubric", label: "Scoring Rubric", icon: ClipboardCheck, badge: criteria.length },
      { id: "profile", label: "Judge Profile", icon: User },
    ],
  }];

  const openCase = (s: any) => {
    setSelected(s);
    const init: Record<string, number> = {};
    criteria.forEach((c) => { init[String(c.id || c.key || c.name)] = Number(s.scores?.[c.id] ?? 0); });
    setScores(init);
    setRemarks(s.remarks || "");
    setMsg("");
  };

  const renderCases = (list: any[], emptyMsg: string) => !list.length ? <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">{emptyMsg}</div> : (
    <div className="grid gap-4 md:grid-cols-2">
      {list.map((s) => {
        const scored = isScored(s);
        return (
          <div key={s.id || s.submission_id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${scored ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
              {scored ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
              {scored ? `Scored: ${s.total_score ?? s.judge_score ?? "Done"}` : "Pending Evaluation"}
            </span>
            <h3 className="mt-2 font-serif text-base font-bold text-ink">{s.title || s.case_title || `Case #${s.id}`}</h3>
            <p className="mt-1 text-xs text-slate-500">{s.doctor_name || s.author_name || "Delegate"}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={() => openCase(s)} className="inline-flex items-center gap-1.5 rounded-xl bg-burgundy px-4 py-2 text-xs font-bold text-white hover:bg-burgundy-dark"><Star className="h-3.5 w-3.5" /> {scored ? "Update Score" : "Evaluate Case"}</button>
              {(s.pdf_url || s.file_path) && <a href={s.pdf_url || s.file_path} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-ink">Open PDF <ExternalLink className="h-3.5 w-3.5" /></a>}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <PortalSidebarLayout portalName="Judge Evaluation Portal" portalBadge="Clinical Jury" userName={user.name || user.first_name || "Judge"} userSub={user.email || "Case Presentation Jury"} groups={groups} activeId={tab} onSelect={(id) => { setTab(id); setSelected(null); }} onRefresh={() => loadData(uid)} loading={loading} onLogout={logout}>
      {msg && <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800">{msg}</div>}
      {selected ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div><h2 className="font-serif text-lg font-bold text-ink">{selected.title || selected.case_title}</h2><p className="text-xs text-slate-500">{selected.doctor_name || selected.author_name}</p></div>
              <button type="button" onClick={() => setSelected(null)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold">← Back</button>
            </div>
            {selected.pdf_url || selected.file_path ? <iframe src={selected.pdf_url || selected.file_path} title="Case PDF" className="mt-4 h-[62vh] w-full rounded-xl border border-slate-200" /> : <div className="mt-4 whitespace-pre-line rounded-xl bg-[#F8FAFC] p-5 text-sm text-slate-700">{selected.abstract || selected.description || "No abstract text attached."}</div>}
          </div>
          <form onSubmit={submitScore} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
            <h3 className="font-serif text-lg font-bold text-ink">Jury Rubric Scoring</h3>
            {(criteria.length ? criteria : [{ id: "overall", name: "Clinical Merit & Presentation", max_score: 100 }]).map((c) => {
              const key = String(c.id || c.key || c.name);
              const max = Number(c.max_score || c.max_marks || 10);
              return <div key={key}><div className="flex justify-between text-xs font-bold text-slate-700"><span>{c.name || c.title}</span><span className="text-burgundy">{scores[key] ?? 0} / {max}</span></div><input type="number" min={0} max={max} value={scores[key] ?? 0} onChange={(e) => setScores({ ...scores, [key]: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" /></div>;
            })}
            <div><label className="text-xs font-bold text-slate-700">Jury Remarks</label><textarea rows={3} value={remarks} onChange={(e) => setRemarks(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-xs" /></div>
            <button type="submit" disabled={saving} className="flex w-full items-center justify-center gap-2 rounded-xl bg-burgundy px-4 py-2.5 text-sm font-bold text-white hover:bg-burgundy-dark">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Save Evaluation</button>
          </form>
        </div>
      ) : (
        <>
          {tab === "overview" && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[{ label: "Assigned", value: submissions.length, id: "all", icon: FileText }, { label: "Pending", value: pendingList.length, id: "pending", icon: Clock }, { label: "Evaluated", value: scoredList.length, id: "scored", icon: CheckCircle2 }, { label: "Completion", value: `${submissions.length ? Math.round((scoredList.length / submissions.length) * 100) : 0}%`, id: "leaderboard", icon: Award }].map((k) => {
                  const Icon = k.icon;
                  return <button key={k.label} type="button" onClick={() => setTab(k.id)} className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-xs hover:border-burgundy"><div className="flex items-center justify-between"><span className="text-xs font-bold uppercase text-slate-500">{k.label}</span><Icon className="h-4 w-4 text-burgundy" /></div><p className="mt-2 font-serif text-3xl font-bold text-ink">{k.value}</p></button>;
                })}
              </div>
              {renderCases(pendingList.slice(0, 4), "All assigned cases have been evaluated!")}
            </div>
          )}
          {tab === "all" && renderCases(submissions, "No case presentations assigned yet.")}
          {tab === "pending" && renderCases(pendingList, "Zero pending cases.")}
          {tab === "scored" && renderCases(scoredList, "No evaluated cases yet.")}
          {tab === "leaderboard" && renderCases(rankedList, "No scored submissions yet.")}
          {tab === "rubric" && <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"><h2 className="font-serif text-lg font-bold text-ink">Scoring Rubric ({criteria.length})</h2><div className="mt-4 space-y-2">{criteria.map((c, i) => <div key={c.id || i} className="flex justify-between rounded-xl bg-[#F8FAFC] px-4 py-3 text-sm"><span className="font-semibold text-ink">{c.name || c.title}</span><span className="font-bold text-burgundy">Max {c.max_score || c.max_marks || 10} pts</span></div>)}</div></div>}
          {tab === "profile" && <div className="max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"><div className="flex items-center gap-3"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFF6FF] text-burgundy"><Scale className="h-6 w-6" /></span><div><h2 className="font-serif text-lg font-bold text-ink">{user.name || user.first_name}</h2><p className="text-xs text-slate-500">{user.email}</p></div></div></div>}
        </>
      )}
    </PortalSidebarLayout>
  );
}
