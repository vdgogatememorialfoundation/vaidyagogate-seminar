"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Loader2, MessageCircle, Send, X } from "lucide-react";

const HIDE_PREFIXES = ["/doctor", "/judge", "/scanner", "/staff", "/support", "/admin"];

export default function LiveChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [faqs, setFaqs] = useState<any[]>([]);
  const [messages, setMessages] = useState<{ from: "bot" | "user"; text: string }[]>([
    { from: "bot", text: "Namaste! How can VGMF Seminar Helpdesk assist you today?" },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!open || faqs.length > 0) return;
    fetch("/api/public/support/faqs")
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => setFaqs(Array.isArray(d) ? d : d?.faqs || []))
      .catch(() => {});
  }, [open, faqs.length]);

  useEffect(() => {
    const onOpenEvent = () => setOpen(true);
    window.addEventListener("vgmf-open-chat", onOpenEvent);
    return () => window.removeEventListener("vgmf-open-chat", onOpenEvent);
  }, []);

  if (pathname && HIDE_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
    return null;
  }

  async function ask(text: string) {
    const q = text.trim();
    if (!q || sending) return;
    setMessages((m) => [...m, { from: "user", text: q }]);
    setInput("");
    setSending(true);
    try {
      const res = await fetch("/api/public/support/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: q }),
      });
      const data = await res.json().catch(() => ({}));
      setMessages((m) => [
        ...m,
        {
          from: "bot",
          text:
            data.reply ||
            data.answer ||
            data.message ||
            "Thank you for reaching out! You can also sign in to the Doctor Portal to raise a support ticket.",
        },
      ]);
    } catch {
      setMessages((m) => [...m, { from: "bot", text: "Unable to reach support right now. Please try again." }]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div className="flex h-[460px] w-[340px] max-w-[92vw] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          <div className="flex items-center justify-between bg-burgundy px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4" />
              <div>
                <p className="text-xs font-bold">VGMF Seminar Helpdesk</p>
                <p className="text-[10px] text-white/80">Live Assistant</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white/15 text-white hover:bg-white/25"
              aria-label="Close chat"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {faqs.length > 0 && (
            <div className="flex gap-1.5 overflow-x-auto border-b border-slate-100 bg-[#FBF8F1] px-3 py-2">
              {faqs.slice(0, 5).map((f: any, i: number) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => ask(f.question || f.q || f.title)}
                  className="shrink-0 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-burgundy hover:text-burgundy"
                >
                  {f.question || f.q || f.title}
                </button>
              ))}
            </div>
          )}

          <div className="flex-1 space-y-2.5 overflow-y-auto p-3">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[85%] break-words rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                  m.from === "user" ? "ml-auto bg-burgundy text-white" : "bg-slate-100 text-ink"
                }`}
              >
                {m.text}
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
            className="flex gap-2 border-t border-slate-100 p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question..."
              className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-ink outline-none focus:border-burgundy focus:bg-white"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center justify-center rounded-xl bg-burgundy px-3.5 py-2 text-white disabled:opacity-50"
              aria-label="Send"
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-full bg-burgundy px-5 py-3 text-xs font-bold text-white shadow-lg transition hover:bg-burgundy-dark"
        >
          <MessageCircle className="h-4 w-4" /> Live Support
        </button>
      )}
    </div>
  );
}
