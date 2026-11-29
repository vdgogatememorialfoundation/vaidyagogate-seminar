"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Home, LifeBuoy, Loader2, LogOut, RefreshCw, Send } from "lucide-react";
import PortalLoginCard from "@/components/PortalLoginCard";

export default function SupportPortalPage() {
  const [user, setUser] = useState<any>(null);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [tickets, setTickets] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const s = await fetch("/api/support-desk/session", { credentials: "include" }).then((r) => (r.ok ? r.json() : null));
        if (s && (s.user || s.id)) setUser(s.user || s);
        else {
          const raw = window.localStorage.getItem("vgmf_support_user");
          if (raw) setUser(JSON.parse(raw));
        }
      } catch {}
      setReady(true);
    })();
  }, []);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetch("/api/support-desk/tickets", { credentials: "include" })
        .then((r) => (r.ok ? r.json() : []))
        .catch(() => []);
      setTickets(Array.isArray(data) ? data : data?.tickets || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) loadTickets();
  }, [user, loadTickets]);

  async function openTicket(id: number) {
    const data = await fetch(`/api/support-desk/tickets/${id}`, { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
    if (data) setSelected(data);
  }

  async function sendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || !reply.trim()) return;
    const tid = selected.id || selected.ticket?.id;
    setSending(true);
    try {
      await fetch(`/api/support-desk/tickets/${tid}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ message: reply.trim() }),
      });
      setReply("");
      openTicket(tid);
      loadTickets();
    } finally {
      setSending(false);
    }
  }

  if (!ready) return null;
  if (!user) {
    return (
      <PortalLoginCard
        title="Support Desk Portal"
        subtitle="Sign in with your Support Agent credentials to respond to doctor tickets and live inquiries."
        portalKey="support"
        onSuccess={(u) => setUser(u)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <header className="border-b border-slate-200 bg-white px-4 py-3.5 sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-burgundy text-white">
              <LifeBuoy className="h-5 w-5" />
            </span>
            <div>
              <h1 className="font-serif text-lg font-bold text-ink">Support Desk Portal</h1>
              <p className="text-xs text-slate-500">{user.name || user.email || "Support Agent"}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={loadTickets} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-bold text-slate-700">
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
            </button>
            <Link href="/" className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-bold text-slate-700">
              <Home className="h-3.5 w-3.5" /> Site
            </Link>
            <button
              type="button"
              onClick={() => { window.localStorage.removeItem("vgmf_support_user"); setUser(null); }}
              className="inline-flex items-center gap-1 rounded-full bg-red-50 px-3.5 py-1.5 text-xs font-bold text-red-600"
            >
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        <div className="space-y-2.5 lg:col-span-5">
          {tickets.map((t: any) => (
            <button
              key={t.id}
              type="button"
              onClick={() => openTicket(t.id)}
              className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs hover:border-burgundy"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-ink">#{t.id} · {t.subject}</p>
                <p className="mt-0.5 truncate text-xs text-slate-500">{t.description}</p>
              </div>
              <span className="shrink-0 rounded-full bg-burgundy/10 px-2.5 py-0.5 text-[11px] font-bold capitalize text-burgundy">
                {t.status}
              </span>
            </button>
          ))}
          {tickets.length === 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No tickets in queue.
            </div>
          )}
        </div>

        <div className="lg:col-span-7">
          {selected ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <h2 className="font-serif text-lg font-bold text-ink">
                #{selected.id || selected.ticket?.id} · {selected.subject || selected.ticket?.subject}
              </h2>
              <div className="max-h-96 space-y-2.5 overflow-y-auto rounded-xl bg-slate-50 p-4 text-xs">
                {(selected.messages || selected.replies || []).map((m: any, i: number) => (
                  <div key={i} className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="font-bold capitalize text-burgundy">{m.sender_type || "Message"}</p>
                    <p className="mt-1 text-slate-700">{m.message || m.body}</p>
                  </div>
                ))}
              </div>
              <form onSubmit={sendReply} className="flex gap-2">
                <input
                  type="text"
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="Type support reply..."
                  className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-burgundy px-5 py-2.5 text-xs font-bold text-white"
                >
                  {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Reply
                </button>
              </form>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-xs text-slate-500">
              Select a support ticket on the left to view the conversation and reply.
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
