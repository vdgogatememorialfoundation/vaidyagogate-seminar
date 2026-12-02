"use client";

import { useEffect, useState } from "react";
import { ClipboardCheck, FileText, CheckCircle2, Clock, Award, ExternalLink } from "lucide-react";
import JudgeCaseExtras from "./JudgeCaseExtras";
import PortalLoginCard from "./PortalLoginCard";
import PortalShell from "./PortalShell";
import { PortalUser, loadPortalUser, clearPortalUser } from "./PortalAuthHelper";

interface CriterionDef {
  key: string;
  label: string;
  maxMarks: number;
}

export default function JudgePortalClient() {
  const [user, setUser] = useState<PortalUser | null>(null);
  const [ready, setReady] = useState(false);
  const [activeTab, setActiveTab] = useState("all");
  const [assignments, setAssignments] = useState<any[]>([]);
  const [criteria, setCriteria] = useState<CriterionDef[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<any>(null);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [remarks, setRemarks] = useState("");
  const [saving, setSaving] = useState(false);
  const [detail, setDetail] = useState<any>(null);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    setUser(loadPortalUser("judge"));
    setReady(true);
  }, []);

  async function loadData(u: PortalUser) {
    setLoading(true);
    try {
      const [aRes, cRes] = await Promise.all([
        fetch(
          `/api/judge/case-assignments?judgeUserId=${encodeURIComponent(String(u.id))}&judgeUserIdString=${encodeURIComponent(String(u.user_id_string || ""))}`,
          { cache: "no-store" }
        ),
        fetch("/api/judge/case/criteria", { cache: "no-store" }),
      ]);
      const aData = await aRes.json().catch(() => []);
      const cData = await cRes.json().catch(() => ({}));
      setAssignments(Array.isArray(aData) ? aData : []);
      const defs: CriterionDef[] = Array.isArray(cData?.criteria) && cData.criteria.length
        ? cData.criteria
        : [
            { key: "clinical_relevance", label: "Clinical Relevance", maxMarks: 10 },
            { key: "methodology", label: "Methodology & Documentation", maxMarks: 10 },
            { key: "ayurvedic_principles", label: "Ayurvedic Principles", maxMarks: 10 },
            { key: "presentation", label: "Clarity & Presentation", maxMarks: 10 },
          ];
      setCriteria(defs);
    } catch {}
    setLoading(false);
  }

  useEffect(() => {
    if (user) loadData(user);
  }, [user]);

  async function openCase(row: any) {
    setSelected(row);
    setMsg(null);
    setDetail(null);
    if (user) {
      fetch(`/api/judge/case/submissions/${Number(row.submission_id || row.id)}/detail?judgeUserId=${encodeURIComponent(String(user.id))}&judgeUserIdString=${encodeURIComponent(String(user.user_id_string || ""))}`, { cache: "no-store" })
        .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
        .then(({ ok, d }) => {
          if (!ok) return setMsg({ type: "err", text: d?.error || "Could not load submission" });
          setDetail(d);
          let arr: any[] = [];
          try { arr = d?.myScore?.criteria_json ? JSON.parse(d.myScore.criteria_json) : []; } catch {}
          if (Array.isArray(arr) && arr.length) setScores((prev) => { const n = { ...prev }; arr.forEach((c: any) => { if (c?.key) n[c.key] = Number(c.score) || 0; }); return n; });
          if (d?.myScore?.remarks) setRemarks(String(d.myScore.remarks));
        })
        .catch(() => {});
    }
    const initial: Record<string, number> = {};
    let existing: Record<string, any> = {};
    try {
      existing = typeof row.criteria_scores === "string" ? JSON.parse(row.criteria_scores) : row.criteria_scores || {};
    } catch {}
    for (const c of criteria) {
      initial[c.key] = Number(existing[c.key] ?? 0);
    }
    setScores(initial);
    setRemarks(String(row.judge_remarks || row.remarks || ""));
  }

  async function submitScore(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || !user) return;
    if (readOnly) return;
    if (!window.confirm("Submit marks? You cannot change them after this.")) return;
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/judge/case/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          judgeUserId: Number(user.id),
          judgeUserIdString: String(user.user_id_string || ""),
          submissionId: Number(selected.submission_id || selected.id),
          criteria: (detail?.criteria || criteria).map((c: any) => ({ key: c.key, score: Number(scores[c.key]) || 0, max: Number(c.maxMarks) || 5 })),
          remarks: remarks.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Failed to save score");
      setMsg({ type: "ok", text: data?.message || "Evaluation score saved successfully." });
      await loadData(user);
      openCase(selected);
    } catch (err: any) {
      setMsg({ type: "err", text: err?.message || "Could not submit evaluation." });
    } finally {
      setSaving(false);
    }
  }

  const locked = !!detail?.myScore?.is_locked;
  const markingClosed = !!(detail?.markingClosed || detail?.marking_closed);
  const readOnly = locked || markingClosed;
  const deadlineDisplay = detail?.markingDeadlineDisplay || detail?.marking_deadline_display || "";

  if (!ready) return null;
  if (!user) {
    return (
      <PortalLoginCard
        portal="judge"
        title="Judge Evaluation Panel"
        subtitle="Blind case review, academic rubrics & scoring"
        onAuthenticated={setUser}
      />
    );
  }

  const scoredCount = assignments.filter((a) => a.total_score !== null && a.total_score !== undefined).length;
  const pendingCount = assignments.length - scoredCount;
  const filtered = assignments.filter((a) => {
    const isScored = a.total_score !== null && a.total_score !== undefined;
    if (activeTab === "pending") return !isScored;
    if (activeTab === "scored") return isScored;
    return true;
  });

  const liveTotal = Object.values(scores).reduce((acc, v) => acc + Number(v || 0), 0);
  const maxTotal = criteria.reduce((acc, c) => acc + Number(c.maxMarks || 0), 0);

  return (
    <PortalShell
      portalTitle="Judge Panel"
      portalBadge="Blind Case Evaluation"
      user={user}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onRefresh={() => loadData(user)}
      refreshing={loading}
      onSignOut={() => { clearPortalUser("judge"); setUser(null); }}
      navItems={[
        { id: "all", label: "All Assigned Cases", icon: <FileText className="h-4 w-4" />, badge: assignments.length },
        { id: "pending", label: "Pending Review", icon: <Clock className="h-4 w-4" />, badge: pendingCount },
        { id: "scored", label: "Evaluated Cases", icon: <CheckCircle2 className="h-4 w-4" />, badge: scoredCount },
      ]}
    >
      <div className="mb-5 grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-[#D1E7E0] bg-white p-4 border-t-4 border-t-[#0F766E]">
          <p className="text-[11px] font-bold uppercase text-[#64748B]">Assigned Cases</p>
          <p className="mt-1 text-2xl font-extrabold text-[#0F172A]">{assignments.length}</p>
        </div>
        <div className="rounded-2xl border border-[#D1E7E0] bg-white p-4 border-t-4 border-t-[#B8860B]">
          <p className="text-[11px] font-bold uppercase text-[#64748B]">Pending</p>
          <p className="mt-1 text-2xl font-extrabold text-[#B8860B]">{pendingCount}</p>
        </div>
        <div className="rounded-2xl border border-[#D1E7E0] bg-white p-4 border-t-4 border-t-[#0F766E]">
          <p className="text-[11px] font-bold uppercase text-[#64748B]">Scored</p>
          <p className="mt-1 text-2xl font-extrabold text-[#0F766E]">{scoredCount}</p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Case List */}
        <div className="lg:col-span-5 space-y-3">
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-[#D1E7E0] bg-white p-8 text-center text-xs text-[#64748B]">
              No case assignments found in this view.
            </div>
          ) : (
            filtered.map((row) => {
              const isScored = row.total_score !== null && row.total_score !== undefined;
              const isSel = selected && Number(selected.submission_id || selected.id) === Number(row.submission_id || row.id);
              return (
                <button
                  key={row.submission_id || row.id}
                  type="button"
                  onClick={() => openCase(row)}
                  className={`w-full rounded-2xl border p-4 text-left transition ${
                    isSel
                      ? "border-[#0F766E] bg-[#ECFDF5]"
                      : "border-[#D1E7E0] bg-white hover:border-[#0F766E]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#F0FDFA] border border-[#D1E7E0] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#0D5C4D]">
                      {row.blind_code || row.submission_code || `CASE #${row.submission_id || row.id}`}
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      isScored ? "bg-[#0F766E] text-white" : "bg-amber-50 text-amber-800 border border-amber-200"
                    }`}>
                      {isScored ? `Scored: ${row.total_score}` : "Pending"}
                    </span>
                  </div>
                  <p className="mt-2 font-serif text-sm font-bold text-[#0F172A]">
                    {row.case_title || row.title || "Untitled Case Presentation"}
                  </p>
                  <p className="mt-1 text-xs text-[#64748B]">
                    {row.program_title || row.category || "National Seminar Case Paper"}
                  </p>
                </button>
              );
            })
          )}
        </div>

        {/* Evaluation Desk */}
        <div className="lg:col-span-7">
          {!selected ? (
            <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-12 text-center">
              <ClipboardCheck className="mx-auto h-8 w-8 text-[#0F766E]" />
              <p className="mt-2 font-serif text-base font-bold text-[#0F172A]">Select a Case to Evaluate</p>
              <p className="mt-1 text-xs text-[#64748B]">
                Choose any assigned submission on the left to review attached files and enter rubric marks.
              </p>
            </div>
          ) : (
            <form onSubmit={submitScore} className="rounded-2xl border border-[#D1E7E0] bg-white p-5 space-y-4">
              <div className="border-b border-[#E2E8F0] pb-3">
                <p className="font-mono text-xs font-bold text-[#0F766E]">
                  {selected.blind_code || selected.submission_code || `CASE #${selected.submission_id || selected.id}`}
                </p>
                <h2 className="mt-1 font-serif text-lg font-bold text-[#0F172A]">
                  {selected.case_title || selected.title || "Case Presentation"}
                </h2>
                {selected.abstract && (
                  <p className="mt-2 rounded-xl bg-[#F8FAFC] p-3 text-xs leading-relaxed text-[#334155]">
                    {selected.abstract}
                  </p>
                )}
              </div>

              {deadlineDisplay && <p className="text-xs text-[#5C5648]">Marking deadline (IST): <b>{deadlineDisplay}</b></p>}
              {locked && <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-3.5 py-2.5 text-xs font-bold text-[#065F46]">Marks submitted and locked. They can no longer be changed.</div>}
              {markingClosed && !locked && <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-800">The marking deadline has passed. Scores can no longer be submitted.</div>}
              <JudgeCaseExtras user={user} submissionId={Number(selected.submission_id || selected.id)} detail={detail} fallbackFiles={Array.isArray(selected.files) ? selected.files : []} />

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#0D5C4D]">Scoring Rubric</p>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-extrabold text-[#0F766E]">
                    <Award className="h-3.5 w-3.5" /> Total: {liveTotal} / {maxTotal}
                  </span>
                </div>

                {criteria.map((c) => (
                  <div key={c.key} className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#FAFBFC] px-3.5 py-2.5">
                    <label className="text-xs font-bold text-[#0F172A]">
                      {c.label} <span className="font-normal text-[#64748B]">(max {c.maxMarks})</span>
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={c.maxMarks}
                      step="0.5"
                      disabled={readOnly}
                      value={scores[c.key] ?? 0}
                      onChange={(e) => setScores((s) => ({ ...s, [c.key]: Math.min(c.maxMarks, Math.max(0, Number(e.target.value))) }))}
                      className="w-20 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-center text-sm font-bold text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#0F172A]">Judge Remarks / Feedback</label>
                <textarea
                  rows={3}
                  disabled={readOnly}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Enter academic feedback or evaluation notes..."
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white p-3 text-xs text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                />
              </div>

              {msg && (
                <div className={`rounded-xl border px-3.5 py-2.5 text-xs font-bold ${
                  msg.type === "ok"
                    ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]"
                    : "border-red-200 bg-red-50 text-red-700"
                }`}>
                  {msg.text}
                </div>
              )}

              <button
                type="submit"
                disabled={saving || readOnly}
                className="w-full rounded-xl bg-[#0F766E] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0D5C4D] disabled:opacity-60"
              >
                {locked ? "Marks locked" : markingClosed ? "Marking closed" : saving ? "Submitting marks..." : "Submit marks (locks scores)"}
              </button>
            </form>
          )}
        </div>
      </div>
    </PortalShell>
  );
}
