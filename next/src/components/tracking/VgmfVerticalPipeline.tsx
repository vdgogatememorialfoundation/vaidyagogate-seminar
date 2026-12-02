"use client";

import { useEffect, useRef, useState } from "react";

export interface VgmfStage {
  id: string;
  label: string;
  caption?: string;
  time?: string;
  reached: boolean;
  active?: boolean;
  badge?: string;
  failed?: boolean;
}

export default function VgmfVerticalPipeline({
  stages,
  failed = false,
  note,
}: {
  stages: VgmfStage[];
  failed?: boolean;
  note?: string;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const [line, setLine] = useState({ left: 30.5, top: 28, height: 0 });

  const lastDoneIdx = stages.map((s) => s.reached || s.active).lastIndexOf(true);

  useEffect(() => {
    const measure = () => {
      const frame = frameRef.current;
      const list = listRef.current;
      if (!frame || !list || lastDoneIdx < 0) {
        setLine((p) => ({ ...p, height: 0 }));
        return;
      }
      const dots = Array.from(list.querySelectorAll<HTMLElement>(":scope > li > .dot"));
      if (!dots.length) return;
      const fRect = frame.getBoundingClientRect();
      const first = dots[0].getBoundingClientRect();
      const targetDot = dots[Math.min(lastDoneIdx, dots.length - 1)].getBoundingClientRect();
      const left = first.left - fRect.left + first.width / 2 - 1.5;
      const top = first.top - fRect.top + first.height / 2;
      const height = Math.max(0, targetDot.top - first.top);
      setLine({ left, top, height });
    };
    const t = window.setTimeout(measure, 60);
    window.addEventListener("resize", measure);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("resize", measure);
    };
  }, [lastDoneIdx, stages.length]);

  return (
    <div className="vgmf-trk">
      {note ? (
        <p className="mb-2.5 text-xs font-semibold text-slate-600">{note}</p>
      ) : null}
      <div className="vgmf-ship-frame" ref={frameRef}>
        <span
          className={`vgmf-ship-fill${failed ? " is-failed" : ""}`}
          style={{ left: line.left, top: line.top, height: line.height }}
          aria-hidden="true"
        />
        <ol ref={listRef} className="vgmf-ship-pipe" role="list">
          {stages.map((st) => {
            const state = st.active ? "active" : st.reached ? "done" : "upcoming";
            return (
              <li
                key={st.id}
                className={`${state}${st.failed || (failed && st.active) ? " is-failed" : ""}`}
              >
                <span className="dot" aria-hidden="true" />
                <div>
                  <div className="vgmf-ship-title">
                    <span className="inline-flex flex-wrap items-center gap-2">
                      <b>{st.label}</b>
                      {st.badge && state !== "upcoming" ? (
                        <span className={`vgmf-ship-badge${st.failed ? " is-late" : ""}`}>
                          {st.badge}
                        </span>
                      ) : null}
                    </span>
                    {st.time && state !== "upcoming" ? (
                      <span className="vgmf-ship-time">{st.time}</span>
                    ) : null}
                  </div>
                  {st.caption && state !== "upcoming" ? (
                    <div className="vgmf-ship-msg">{st.caption}</div>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

export function buildSeminarAppStages(app: any): { stages: VgmfStage[]; failed: boolean } {
  const st = String(app?.status || "").toLowerCase();
  const failed = /cancel|reject|expir|fail|refund/.test(st);
  const certDone = st === "certificate_issued";
  const checkedIn = certDone || st === "checked_in" || st === "attended" || st === "completed" || Number(app?.scan_count || 0) > 0;
  const ticketIssued = checkedIn || ["e_ticket_issued", "confirmed", "ticket_issued"].includes(st) || Boolean(app?.ticket_id || app?.ticket_code);
  const paidOrApproved = ticketIssued || ["approved", "paid", "payment_received", "registered"].includes(st);

  const fmt = (d?: string | null) =>
    d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";

  if (failed) {
    return {
      failed: true,
      stages: [
        { id: "submitted", label: "Application Submitted", caption: `App #${app?.application_no || app?.id || ""}`, time: fmt(app?.created_at), reached: true },
        { id: "stopped", label: st.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()), caption: "This registration is no longer active.", badge: "Closed", reached: true, active: true, failed: true },
      ],
    };
  }

  return {
    failed: false,
    stages: [
      { id: "submitted", label: "Application Submitted", caption: `Application #${app?.application_no || app?.id || "—"} received`, time: fmt(app?.created_at), reached: true, active: !paidOrApproved },
      { id: "confirmed", label: "Approved & Payment Confirmed", caption: paidOrApproved ? "Registration verified & confirmed" : "Awaiting payment / approval", badge: paidOrApproved ? "Confirmed" : undefined, reached: paidOrApproved, active: paidOrApproved && !ticketIssued },
      { id: "ticket", label: "QR E-Ticket Issued", caption: app?.ticket_code || app?.ticket_id ? `Ticket ${app.ticket_code || app.ticket_id}` : "Digital entry pass generated", reached: ticketIssued, active: ticketIssued && !checkedIn },
      { id: "checkin", label: "Venue Gate Check-In", caption: checkedIn ? "Attendance verified at seminar gate" : "Scan QR at venue entrance", reached: checkedIn, active: checkedIn && !certDone },
      { id: "cert", label: "E-Certificate Issued", caption: certDone ? "Verified PDF certificate ready to download" : "Issued after attendance verification", badge: certDone ? "Ready" : undefined, reached: certDone, active: certDone },
    ],
  };
}

export function buildCaseAppStages(c: any): { stages: VgmfStage[]; failed: boolean } {
  const st = String(c?.status || "submitted").toLowerCase();
  const failed = /reject|disqualif|withdraw|cancel|plagiar/.test(st);
  const announced = ["selected", "winner", "shortlisted", "announced", "finalist"].includes(st);
  const judged = announced || ["judged", "scored", "evaluated", "reviewed"].includes(st) || c?.total_score != null;
  const underReview = judged || ["under_review", "assigned", "in_review", "approved", "verified"].includes(st);

  const fmt = (d?: string | null) =>
    d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";

  if (failed) {
    return {
      failed: true,
      stages: [
        { id: "submitted", label: "Case Presentation Submitted", time: fmt(c?.created_at), reached: true },
        { id: "failed", label: st.replace(/_/g, " ").replace(/\b\w/g, (m) => m.toUpperCase()), caption: "Submission was not shortlisted.", badge: "Closed", reached: true, active: true, failed: true },
      ],
    };
  }

  return {
    failed: false,
    stages: [
      { id: "submitted", label: "Case Presentation Submitted", caption: c?.title || c?.case_title || `Submission #${c?.id || ""}`, time: fmt(c?.created_at), reached: true, active: !underReview },
      { id: "review", label: "Under Jury Review", caption: "Assigned to clinical evaluation panel", badge: underReview && !judged ? "In Review" : undefined, reached: underReview, active: underReview && !judged },
      { id: "judged", label: "Jury Evaluation Completed", caption: c?.total_score != null ? `Evaluated · Score ${c.total_score}` : "Rubric scoring complete", reached: judged, active: judged && !announced },
      { id: "result", label: "Result & Selection Announced", caption: announced ? `Status: ${c?.status}` : "Pending final jury results", badge: announced ? "Announced" : undefined, reached: announced, active: announced },
    ],
  };
}
