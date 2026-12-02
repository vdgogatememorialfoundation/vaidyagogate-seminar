"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Eye, MessageSquare, UserRound, X } from "lucide-react";
import { PortalUser } from "./PortalAuthHelper";

const jq = (u: PortalUser) => `judgeUserId=${encodeURIComponent(String(u.id))}&judgeUserIdString=${encodeURIComponent(String(u.user_id_string || ""))}`;

function FileCard({ f, user }: { f: any; user: PortalUser }) {
  const [url, setUrl] = useState<string | null>(null);
  const kind = f.preview_kind || "download";
  const viewUrl = f.view_url || f.file_path || `/api/case/files/${f.id}`;
  const dlUrl = f.download_url || viewUrl;
  async function preview() {
    let u = viewUrl;
    if (f.id) {
      try {
        const r = await fetch(`/api/case/files/${f.id}/access?judgeUserId=${encodeURIComponent(String(user.id))}&download=0`);
        const d = await r.json();
        if (r.ok && d.url) u = d.url;
      } catch {}
    }
    setUrl(u);
  }
  return (
    <div className="rounded-xl border border-[#E4D8C4] bg-white p-3">
      <p className="text-xs font-bold text-[#0B1F3A]">{f.original_name || f.file_type || `File #${f.id}`}</p>
      <div className="mt-2 flex gap-2">
        <button type="button" onClick={url ? () => setUrl(null) : preview} className="inline-flex items-center gap-1 rounded-lg border border-[#8F2D2D] px-2.5 py-1 text-xs font-bold text-[#8F2D2D] hover:bg-[#F7F3EA]">
          <Eye className="h-3.5 w-3.5" /> {url ? "Hide" : "Preview"}
        </button>
        <a href={dlUrl} target="_blank" rel="noopener" className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] px-2.5 py-1 text-xs font-bold text-[#0B1F3A] hover:bg-[#F8FAFC]">
          <Download className="h-3.5 w-3.5" /> Download
        </a>
      </div>
      {url && (
        <div className="mt-2 overflow-hidden rounded-lg border border-[#E4D8C4] bg-[#F8FAFC]">
          {kind === "pdf" ? <iframe src={url} title="PDF" className="h-[480px] w-full" />
            : kind === "video" ? <video controls src={url} className="w-full" />
            // eslint-disable-next-line @next/next/no-img-element
            : kind === "image" ? <img src={url} alt="Preview" className="w-full" />
            : <p className="p-4 text-xs text-[#5C5648]">Preview not available. Use Download.</p>}
        </div>
      )}
    </div>
  );
}

function MessagesModal({ user, submissionId, participant, onClose }: { user: PortalUser; submissionId: number; participant: any; onClose: () => void }) {
  const [list, setList] = useState<any[] | null>(null);
  const [err, setErr] = useState("");
  const [subject, setSubject] = useState(`Regarding your case presentation (${participant?.application_no || ""})`);
  const [message, setMessage] = useState("");
  const [info, setInfo] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const judgeName = [user.first_name, user.last_name].filter(Boolean).join(" ").trim() || "Judge";

  async function load() {
    try {
      const r = await fetch(`/api/judge/case/submissions/${submissionId}/messages?${jq(user)}`, { cache: "no-store" });
      const d = await r.json();
      if (!r.ok) return setErr(d.error || "Could not load messages");
      setList(d.messages || []);
    } catch { setErr("Network error"); }
  }
  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, []);
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [list]);

  async function send() {
    if (!message.trim()) return setErr("Please enter a message.");
    setErr(""); setInfo("Sending…");
    try {
      const r = await fetch(`/api/judge/case/submissions/${submissionId}/contact`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ judgeUserId: Number(user.id), judgeUserIdString: String(user.user_id_string || ""), subject: subject.trim(), message: message.trim() }),
      });
      const d = await r.json();
      if (!r.ok) { setInfo(""); return setErr(d.error || "Send failed"); }
      setMessage("");
      setInfo(d.emailSent ? d.message || "Message sent by email." : d.emailError ? `${d.message || "Message saved in portal."} Email was not delivered — ask Admin to check Integrations → email settings and Notifications → Logs.` : d.message || "Message saved in portal.");
      load();
    } catch { setInfo(""); setErr("Network error"); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between border-b border-[#E4D8C4] p-4">
          <div>
            <h2 className="font-serif text-lg font-bold text-[#0B1F3A]">Messages</h2>
            <p className="text-xs text-[#5C5648]">App <b>{participant?.application_no || "—"}</b> · {participant?.fullName || "Participant"}{participant?.email ? ` · ${participant.email}` : ""}</p>
            <p className="text-[11px] text-[#5C5648]">From: <b>{judgeName} | Vaidya Gogate Memorial Foundation</b></p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1 hover:bg-[#F7F3EA]"><X className="h-5 w-5" /></button>
        </div>
        <div ref={box} className="flex-1 space-y-2 overflow-y-auto bg-[#FFFDF8] p-4">
          {list === null && !err && <p className="text-center text-xs text-[#5C5648]">Loading…</p>}
          {list && list.length === 0 && <p className="text-center text-xs text-[#5C5648]">No messages yet. Send the first message below.</p>}
          {(list || []).map((m, i) => {
            const mine = m.direction === "judge";
            return (
              <div key={i} className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${mine ? "ml-auto bg-[#8F2D2D] text-white" : "bg-[#F7F3EA] text-[#0B1F3A]"}`}>
                <p className={`text-[10px] font-semibold ${mine ? "text-white/80" : "text-[#5C5648]"}`}>
                  {mine ? "You" : m.authorName || "Participant"}{m.source === "email" ? " · Email" : ""} · {m.createdAt ? new Date(m.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : ""}
                </p>
                <p className="whitespace-pre-wrap">{m.body}</p>
              </div>
            );
          })}
        </div>
        <div className="space-y-2 border-t border-[#E4D8C4] p-4">
          {list && list.length === 0 && (
            <label className="block text-xs font-semibold">Subject (first message only)
              <input value={subject} onChange={(e) => setSubject(e.target.value)} className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm" />
            </label>
          )}
          <textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Type your message to the participant…" className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm" />
          {err && <p className="text-xs font-semibold text-[#B91C1C]">{err}</p>}
          {info && <p className="text-xs font-semibold text-[#15803D]">{info}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={send} className="rounded-lg bg-[#8F2D2D] px-4 py-2 text-sm font-bold text-white hover:bg-[#6A1F1F]">Send reply</button>
            <button type="button" onClick={onClose} className="rounded-lg border border-[#CBD5E1] px-4 py-2 text-sm font-semibold">Close</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function JudgeCaseExtras({ user, submissionId, detail, fallbackFiles }: { user: PortalUser; submissionId: number; detail: any; fallbackFiles?: any[] }) {
  const [msgOpen, setMsgOpen] = useState(false);
  const p = detail?.participant;
  const files: any[] = detail?.files || fallbackFiles || [];
  return (
    <div className="space-y-3">
      {p && (
        <div className="rounded-xl border border-[#E4D8C4] bg-[#F7F3EA] p-3 text-xs">
          <div className="mb-2 flex items-center justify-between">
            <p className="flex items-center gap-1.5 font-bold text-[#0B1F3A]"><UserRound className="h-4 w-4" /> Participant</p>
            <button type="button" onClick={() => setMsgOpen(true)} className="inline-flex items-center gap-1 rounded-lg bg-[#8F2D2D] px-2.5 py-1 text-xs font-bold text-white hover:bg-[#6A1F1F]">
              <MessageSquare className="h-3.5 w-3.5" /> Messages
            </button>
          </div>
          <dl className="grid grid-cols-[90px_1fr] gap-x-2 gap-y-1">
            <dt className="text-[#5C5648]">Application</dt><dd className="font-mono">{p.application_no || "—"}</dd>
            <dt className="text-[#5C5648]">Name</dt><dd>{p.fullName || "—"}</dd>
            <dt className="text-[#5C5648]">Email</dt><dd>{p.email || "—"}</dd>
            <dt className="text-[#5C5648]">Phone</dt><dd>{p.phone || "—"}</dd>
            <dt className="text-[#5C5648]">WhatsApp</dt><dd>{p.whatsapp || "—"}</dd>
            <dt className="text-[#5C5648]">Topic</dt><dd>{p.topic || detail?.submission?.title || "—"}</dd>
          </dl>
        </div>
      )}
      <div>
        <p className="mb-1.5 text-xs font-bold text-[#0B1F3A]">Submitted Documents</p>
        {files.length === 0 ? <p className="text-xs text-[#5C5648]">No files attached.</p> : (
          <div className="grid gap-2">{files.map((f) => <FileCard key={f.id} f={f} user={user} />)}</div>
        )}
      </div>
      {msgOpen && <MessagesModal user={user} submissionId={submissionId} participant={p} onClose={() => setMsgOpen(false)} />}
    </div>
  );
}
