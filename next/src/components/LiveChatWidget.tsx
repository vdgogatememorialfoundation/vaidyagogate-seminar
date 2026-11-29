"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Headset, Loader2, Search, Send, UserRound, X } from "lucide-react";

const HIDE_PREFIXES = ["/doctor", "/judge", "/scanner", "/staff", "/support", "/admin", "/live-chat", "/maintenance"];
const TRACK_RE = /\b(SEM-[\w-]+|CASE-[\w-]+|TKT_[\w-]+|LCHAT-\d{12}|\d{12})\b/i;

type Msg = { from: "bot" | "user" | "agent" | "system"; text: string; label?: string };
type Faq = { q: string; a: string };
type Hours = { hoursLabel?: string; agentsAvailableNow?: boolean; websiteLiveChatEnabled?: boolean;
  doctorPortalLiveChatEnabled?: boolean; liveChatEnabled?: boolean };

function visitorKey(): string {
  try {
    let k = localStorage.getItem("vgmf_support_visitor") || "";
    if (!k) {
      k = "v_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem("vgmf_support_visitor", k);
    }
    return k;
  } catch {
    return "v_" + Date.now().toString(36);
  }
}

async function postJson(url: string, body: unknown) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

export default function LiveChatWidget({ portal = "website" }: { portal?: "website" | "doctor" } = {}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [hours, setHours] = useState<Hours | null>(null);
  const [messages, setMessages] = useState<Msg[]>([
    {
      from: "bot",
      text: "Namaste! Ask about seminars, registration, payments, certificates or case presentations. You can also track an application number.",
    },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState<{ key: string; agent?: string; status?: string } | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [formState, setFormState] = useState("");
  const since = useRef(0);
  const bottom = useRef<HTMLDivElement>(null);

  const liveEnabled = hours
    ? ((portal === "doctor" ? hours.doctorPortalLiveChatEnabled : hours.websiteLiveChatEnabled) ?? hours.liveChatEnabled) !== false
    : false;
  const agentsOnline = !!(hours?.agentsAvailableNow && liveEnabled);

  const add = useCallback((m: Msg) => setMessages((list) => [...list, m]), []);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("vgmf-open-chat", onOpen);
    return () => window.removeEventListener("vgmf-open-chat", onOpen);
  }, []);

  useEffect(() => {
    if (!open || hours) return;
    fetch(`/api/public/support/hours?portal=${portal}`, { cache: "no-store" })
      .then((r) => r.json())
      .then(setHours)
      .catch(() => setHours({}));
    fetch("/api/public/support/faqs", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setFaqs((Array.isArray(d) ? d : d?.faqs || []).filter((f: Faq) => f && f.q)))
      .catch(() => {});
  }, [open, hours]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [messages, showForm, open]);

  useEffect(() => {
    if (!live?.key) return;
    let stop = false;
    const poll = async () => {
      try {
        const rows = await fetch(`/api/public/support/live/${encodeURIComponent(live.key)}/messages?since=${since.current}`, {
          cache: "no-store",
        }).then((r) => r.json());
        for (const m of Array.isArray(rows) ? rows : []) {
          if (m.id > since.current) since.current = m.id;
          const st = String(m.sender_type || "").toLowerCase();
          if (st === "visitor") continue;
          add({
            from: st === "system" ? "system" : "agent",
            text: m.message,
            label: m.sender_name || (st === "system" ? "Support desk" : "Support agent"),
          });
        }
        const s = await fetch(`/api/public/support/live/${encodeURIComponent(live.key)}`, { cache: "no-store" }).then((r) => r.json());
        if (stop || !s) return;
        if (s.needsContactForm) setShowForm(true);
        if (s.agentName !== live.agent || s.status !== live.status) {
          setLive((cur) => (cur ? { ...cur, agent: s.agentName || cur.agent, status: s.status } : cur));
        }
      } catch {}
    };
    poll();
    const iv = setInterval(poll, 3000);
    return () => {
      stop = true;
      clearInterval(iv);
    };
  }, [live?.key, live?.agent, live?.status, add]);

  if (portal !== "doctor" && pathname && HIDE_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"))) return null;

  async function startLive(first?: string) {
    if (!agentsOnline) {
      add({
        from: "system",
        label: "Support desk",
        text: `Our team is offline right now${hours?.hoursLabel ? ` (available ${hours.hoursLabel})` : ""}. Leave your details and we will contact you.`,
      });
      setShowForm(true);
      return;
    }
    setBusy(true);
    try {
      const d = await postJson("/api/public/support/live/start", { visitorKey: visitorKey(), message: first || "Hello, I need help." });
      since.current = 0;
      setLive({ key: String(d.chatRef || d.sessionId), agent: d.agentName, status: d.status });
      add({ from: "system", label: "Support desk", text: d.agentName ? `${d.agentName} has joined the chat.` : "Connecting you to a support agent…" });
      if (d.status === "offline" || d.canLive === false) setShowForm(true);
    } catch {
      add({ from: "bot", text: "Could not start a live chat. Please email care@vaidyagogate.org." });
    } finally {
      setBusy(false);
    }
  }

  async function ask(raw: string) {
    const text = raw.trim();
    if (!text || busy) return;
    add({ from: "user", text });
    setInput("");
    if (live?.key && live.status !== "closed") {
      try {
        await postJson(`/api/public/support/live/${encodeURIComponent(live.key)}/message`, { message: text, visitorKey: visitorKey() });
      } catch {
        add({ from: "bot", text: "Message not sent. Please try again." });
      }
      return;
    }
    if (/live chat|talk to (a )?(human|agent)|support agent/i.test(text)) return startLive(text);
    setBusy(true);
    try {
      const ref = text.match(TRACK_RE)?.[1];
      if (ref && /track|status|application|where|check/i.test(text)) {
        const tr = await fetch(`/api/public/support/track?q=${encodeURIComponent(ref)}`).then((r) => r.json());
        if (tr.error) add({ from: "bot", text: tr.error });
        else if (tr.type === "seminar") add({ from: "bot", text: `Seminar application ${tr.applicationNo}: ${tr.status}${tr.seminarTitle ? ` (${tr.seminarTitle})` : ""}.` });
        else if (tr.type === "case") add({ from: "bot", text: `Case submission ${tr.applicationNo}: ${tr.status}.` });
        else if (tr.type === "support_ticket") add({ from: "bot", text: `Support ticket ${tr.ticketRef}: ${tr.status}.` });
        return;
      }
      const d = await postJson("/api/public/support/chat", { message: text, applicationNo: ref });
      add({ from: "bot", text: d.reply || "Thank you! Our team will get back to you." });
    } catch {
      add({ from: "bot", text: "Sorry, something went wrong. Please email care@vaidyagogate.org." });
    } finally {
      setBusy(false);
    }
  }

  async function sendForm(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim() || !form.message.trim()) {
      setFormState("Please fill in all fields.");
      return;
    }
    setFormState("Sending…");
    try {
      const payload = { ...form, visitorKey: visitorKey(), subject: "Website support request" };
      const d = live?.key
        ? await postJson(`/api/public/support/live/${encodeURIComponent(live.key)}/contact-form`, payload)
        : await postJson("/api/public/contact-inquiry", payload);
      const ref = d.ticketRef || d.inquiryRef;
      setShowForm(false);
      setFormState("");
      add({ from: "system", label: "Support desk", text: `Thank you, your request was sent${ref ? ` (${ref})` : ""}. We will contact you by email or phone.` });
    } catch (err: any) {
      setFormState(err.message || "Could not send.");
    }
  }

  const status = live?.agent
    ? `Chatting with ${live.agent}`
    : live
      ? "Waiting for an agent…"
      : agentsOnline
        ? "Agents online"
        : hours
          ? "Offline · leave a message"
          : "Seminar support";

  return (
    <div className={`fixed right-4 z-50 font-sans sm:right-5 ${portal === "doctor" ? "bottom-[calc(6.5rem+env(safe-area-inset-bottom))] lg:bottom-5" : "bottom-5"}`}>
      {open ? (
        <div className="flex h-[560px] max-h-[calc(100dvh-9rem)] lg:max-h-[calc(100vh-2.5rem)] w-[370px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-3xl border border-border bg-[#FFFDF8] shadow-[0_24px_60px_-16px_rgba(143,45,45,0.25)]">
          <div className="relative border-b border-border bg-gradient-to-br from-white to-[#F7F3EA] px-5 pb-5 pt-4 text-ink">
            <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-burgundy via-gold to-burgundy" />
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 ring-gold/50">
                  <Headset className="h-5 w-5 text-burgundy" />
                </span>
                <div>
                  <p className="font-serif text-base font-semibold leading-tight">Seminar Help Desk</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#5C5648]">
                    <span className={`h-2 w-2 rounded-full ${agentsOnline || live?.agent ? "bg-emerald-500" : "bg-[#C9BFAE]"}`} />
                    {status}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-white text-ink hover:border-burgundy hover:text-burgundy"
                aria-label="Close chat"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((m, i) =>
              m.from === "user" ? (
                <div key={i} className="ml-auto max-w-[80%] rounded-2xl rounded-br-md bg-burgundy px-3.5 py-2.5 text-[13px] leading-relaxed text-white">
                  {m.text}
                </div>
              ) : m.from === "system" ? (
                <p key={i} className="mx-auto max-w-[90%] rounded-full bg-[#F3E6D0] px-3 py-1.5 text-center text-[11px] font-medium text-[#5C5648]">
                  {m.text}
                </p>
              ) : (
                <div key={i} className="flex max-w-[88%] items-end gap-2">
                  <span className="mb-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F3E6D0] text-burgundy">
                    {m.from === "agent" ? <UserRound className="h-3.5 w-3.5" /> : <Headset className="h-3.5 w-3.5" />}
                  </span>
                  <div className="rounded-2xl rounded-bl-md border border-border bg-white px-3.5 py-2.5 text-[13px] leading-relaxed text-ink shadow-sm">
                    {m.label && <p className="mb-0.5 text-[10px] font-bold uppercase tracking-wider text-burgundy">{m.label}</p>}
                    <p className="whitespace-pre-line">{m.text}</p>
                  </div>
                </div>
              ),
            )}

            {messages.length === 1 && faqs.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5C5648]">Popular questions</p>
                {faqs.slice(0, 4).map((f, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      add({ from: "user", text: f.q });
                      add({ from: "bot", text: f.a });
                    }}
                    className="block w-full rounded-xl border border-border bg-white px-3 py-2 text-left text-[12px] font-semibold text-ink transition hover:border-burgundy hover:text-burgundy"
                  >
                    {f.q}
                  </button>
                ))}
              </div>
            )}

            {showForm && (
              <form onSubmit={sendForm} className="space-y-2 rounded-2xl border border-gold/40 bg-white p-3">
                <p className="text-[12px] font-semibold text-ink">Leave your details and our team will contact you.</p>
                {(["name", "email", "phone"] as const).map((k) => (
                  <input
                    key={k}
                    type={k === "email" ? "email" : k === "phone" ? "tel" : "text"}
                    placeholder={k === "name" ? "Full name" : k === "email" ? "Email" : "Mobile number"}
                    value={form[k]}
                    onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                    className="w-full rounded-lg border border-border bg-[#FBF8F1] px-3 py-2 text-[12px] text-ink outline-none focus:border-burgundy"
                  />
                ))}
                <textarea
                  placeholder="How can we help?"
                  rows={3}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full resize-none rounded-lg border border-border bg-[#FBF8F1] px-3 py-2 text-[12px] text-ink outline-none focus:border-burgundy"
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-burgundy">{formState}</span>
                  <button type="submit" className="rounded-full bg-burgundy px-4 py-1.5 text-[12px] font-bold text-white hover:bg-burgundy-dark">
                    Send
                  </button>
                </div>
              </form>
            )}
            <div ref={bottom} />
          </div>

          <div className="border-t border-border bg-white px-3 pb-3 pt-2">
            {!live && liveEnabled && (
              <button
                type="button"
                onClick={() => startLive()}
                disabled={busy}
                className="mb-2 flex w-full items-center justify-center gap-2 rounded-full border border-ink/15 bg-[#F7F3EA] py-2 text-[12px] font-bold text-ink hover:border-burgundy hover:text-burgundy disabled:opacity-50"
              >
                <UserRound className="h-3.5 w-3.5" />
                {agentsOnline ? "Talk to a support agent" : "Leave a message for our team"}
              </button>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                ask(input);
              }}
              className="flex items-center gap-2 rounded-full border border-border bg-[#FBF8F1] py-1 pl-4 pr-1 focus-within:border-burgundy"
            >
              <Search className="h-3.5 w-3.5 shrink-0 text-[#5C5648]" />
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={live ? "Type your message…" : "Ask a question or enter an application no."}
                className="min-w-0 flex-1 bg-transparent py-1.5 text-[13px] text-ink outline-none placeholder:text-[#8A826F]"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-burgundy text-white disabled:opacity-40"
                aria-label="Send"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </button>
            </form>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="group flex items-center gap-3 rounded-full border border-border bg-white py-2 pl-2 pr-5 text-ink shadow-[0_12px_30px_-10px_rgba(143,45,45,0.35)] ring-1 ring-gold/30 transition hover:-translate-y-0.5"
          aria-label="Open seminar help desk"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-burgundy to-burgundy-dark">
            <Headset className="h-5 w-5 text-white" />
          </span>
          <span className="text-left leading-tight">
            <span className="block text-[13px] font-bold">Need help?</span>
            <span className="block text-[10px] font-medium text-burgundy">Seminar help desk</span>
          </span>
        </button>
      )}
    </div>
  );
}
