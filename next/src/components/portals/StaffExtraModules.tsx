"use client";

import { useEffect, useRef, useState } from "react";
import { PortalUser, portalHeaders } from "./PortalAuthHelper";

const card = "rounded-2xl border border-[#E4D8C4] bg-white p-5";
const h2 = "mb-3 font-serif text-base font-bold text-[#0B1F3A]";
const input = "w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0B1F3A] outline-none focus:border-[#8F2D2D]";
const btn = "rounded-lg bg-[#8F2D2D] px-4 py-2 text-sm font-bold text-white hover:bg-[#6A1F1F] disabled:opacity-50";
const btnMuted = "rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold text-[#0B1F3A] hover:bg-[#F8FAFC]";

async function api(url: string, user: PortalUser, opts: RequestInit = {}) {
  const res = await fetch(url, { cache: "no-store", credentials: "same-origin", ...opts, headers: { ...portalHeaders(user), ...(opts.headers || {}) } });
  const data = await res.json().catch(() => ({}));
  return { res, data: data as any };
}

function Msg({ text, tone }: { text: string; tone: "ok" | "err" | "info" }) {
  if (!text) return null;
  const c = tone === "ok" ? "text-[#15803D]" : tone === "err" ? "text-[#B91C1C]" : "text-[#5C5648]";
  return <p className={`mt-2 text-sm font-semibold ${c}`}>{text}</p>;
}

export function StaffInventory({ user }: { user: PortalUser }) {
  const [books, setBooks] = useState<any[]>([]);
  const [langs, setLangs] = useState<any[]>([]);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [msg, setMsg] = useState<{ t: string; tone: "ok" | "err" | "info" }>({ t: "Loading…", tone: "info" });

  async function load() {
    const { res, data } = await api("/api/staff/book-sales/inventory", user);
    if (!res.ok) return setMsg({ t: data.error || "Could not load inventory", tone: "err" });
    const m: Record<string, number> = {};
    (data.inventory || []).forEach((r: any) => (m[`${r.book_id}::${r.language}`] = Number(r.qty_on_hand) || 0));
    setBooks(data.books || []);
    setLangs(data.languages || []);
    setQty(m);
    setMsg({ t: !(data.books || []).length || !(data.languages || []).length ? "No book catalog configured." : "", tone: "info" });
  }
  useEffect(() => { load(); }, []);

  async function save() {
    setMsg({ t: "Saving…", tone: "info" });
    const rows = books.flatMap((b) => langs.map((l) => ({ bookId: b.id, language: l.id, qty_on_hand: qty[`${b.id}::${l.id}`] || 0, low_stock_threshold: 5 })));
    const { res, data } = await api("/api/staff/book-sales/inventory", user, { method: "POST", body: JSON.stringify({ actingStaffId: user.id, rows }) });
    if (!res.ok) return setMsg({ t: data.error || "Failed", tone: "err" });
    setMsg({ t: "Saved", tone: "ok" });
    load();
  }

  return (
    <div className={card}>
      <h2 className={h2}>Book Inventory</h2>
      <p className="mb-3 text-xs text-[#5C5648]">Update quantities on hand. Doctors cannot order more than available stock.</p>
      {books.length > 0 && langs.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-[#E4D8C4] bg-[#F7F3EA] text-[#6A1F1F]"><th className="px-3 py-2">Book</th><th className="px-3 py-2">Language</th><th className="px-3 py-2">Qty on hand</th></tr></thead>
            <tbody>
              {books.flatMap((b) => langs.map((l) => {
                const k = `${b.id}::${l.id}`;
                return (
                  <tr key={k} className="border-b border-[#F1EADC]">
                    <td className="px-3 py-2 font-semibold">{b.title}</td>
                    <td className="px-3 py-2">{l.label}</td>
                    <td className="px-3 py-2"><input type="number" min={0} value={qty[k] ?? 0} onChange={(e) => setQty({ ...qty, [k]: parseInt(e.target.value, 10) || 0 })} className="w-24 rounded-lg border border-[#CBD5E1] px-2 py-1.5" /></td>
                  </tr>
                );
              }))}
            </tbody>
          </table>
        </div>
      )}
      <div className="mt-4 flex items-center gap-3">
        <button type="button" className={btn} onClick={save} disabled={!books.length}>Save inventory</button>
      </div>
      <Msg text={msg.t} tone={msg.tone} />
    </div>
  );
}

function loadRazorpay(): Promise<boolean> {
  return new Promise((resolve) => {
    if ((window as any).Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export function StaffOnSpotPos({ user }: { user: PortalUser }) {
  const [seminars, setSeminars] = useState<any[]>([]);
  const [methods, setMethods] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<any[] | null>(null);
  const [searchMsg, setSearchMsg] = useState("");
  const [f, setF] = useState({ seminarId: "", dayId: "", amount: "", first: "", middle: "", last: "", phone: "", email: "", method: "cash", userId: "" });
  const [status, setStatus] = useState<{ t: string; tone: "ok" | "err" | "info" }>({ t: "", tone: "info" });
  const [pay, setPay] = useState<any>(null);
  const [pollMsg, setPollMsg] = useState("");
  const [link, setLink] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const poll = useRef<ReturnType<typeof setInterval> | null>(null);
  const role = String(user.user_role || "").toLowerCase();

  useEffect(() => {
    fetch("/api/seminars?bucket=current", { cache: "no-store" }).then((r) => r.json()).then((d) => setSeminars(d.seminars || (Array.isArray(d) ? d : []))).catch(() => {});
    api(`/api/admin/payments/methods?actingAdminId=${encodeURIComponent(String(user.id))}`, user).then(({ res, data }) => {
      const m = data.methods || data;
      if (res.ok && Array.isArray(m) && m.length) { setMethods(m); setF((x) => ({ ...x, method: (m.find((y: any) => !y.disabled) || m[0]).id })); }
    });
    return () => stopPoll();
  }, []);

  function stopPoll() { if (poll.current) clearInterval(poll.current); poll.current = null; }
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const sem = seminars.find((s) => String(s.id) === String(f.seminarId));
  const method = methods.find((m) => m.id === f.method);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    if (q.trim().length < 2) return setSearchMsg("Type at least 2 characters.");
    setSearchMsg("Searching…");
    const { res, data } = await api(`/api/pos/search?q=${encodeURIComponent(q.trim())}`, user);
    if (!res.ok) { setResults(null); return setSearchMsg(data.error || "Search failed"); }
    const list = data.results || [];
    setResults(list);
    setSearchMsg(list.length ? "" : "Not registered in the system. Fill the form below to register or send a private link.");
  }

  function pick(u: any) {
    const parts = String(u.name || "").trim().split(/\s+/);
    setF((x) => ({ ...x, userId: String(u.id || u.userId || ""), first: u.firstName || parts[0] || "", middle: u.middleName || (parts.length > 2 ? parts.slice(1, -1).join(" ") : ""), last: u.lastName || (parts.length > 1 ? parts[parts.length - 1] : ""), phone: u.phone || "", email: u.email || "" }));
  }

  async function openCheckout(p: any) {
    if (!(await loadRazorpay())) return setStatus({ t: "Could not load Razorpay checkout.", tone: "err" });
    const rzp = new (window as any).Razorpay({
      key: p.keyId || p.key, amount: p.amountPaise || Math.round(Number(p.amount || 0) * 100), currency: p.currency || "INR",
      order_id: p.razorpayOrderId || p.orderId, name: "VGMF Seminar", description: p.orderIdString || "On-spot registration",
      prefill: { name: [f.first, f.last].filter(Boolean).join(" "), email: f.email, contact: f.phone },
      handler: () => setPollMsg("Payment submitted — waiting for confirmation…"),
    });
    rzp.on("payment.failed", (r: any) => setStatus({ t: r?.error?.description || "Payment failed or was cancelled.", tone: "err" }));
    rzp.open();
  }

  function startPoll(orderDbId: any) {
    stopPoll();
    poll.current = setInterval(async () => {
      const { res, data } = await api(`/api/admin/payments/poll/${encodeURIComponent(orderDbId)}?actingAdminId=${encodeURIComponent(String(user.id))}`, user);
      if (!res.ok) return;
      if (data.paid) {
        stopPoll();
        setStatus({ t: `Payment received — ticket ${data.ticketId || "issued"}. Doctor must complete profile in portal.`, tone: "ok" });
        setPollMsg(data.message || "Payment complete. E-ticket issued.");
        setPay(null);
      } else if (data.message) setPollMsg(data.message);
    }, 4000);
  }

  async function register() {
    if (!f.seminarId) return setStatus({ t: "Select a seminar.", tone: "err" });
    stopPoll(); setPay(null); setPollMsg(""); setBusy(true);
    setStatus({ t: "Registering…", tone: "info" });
    const { res, data } = await api("/api/admin/pos/register", user, {
      method: "POST",
      body: JSON.stringify({ actingAdminId: user.id, seminarId: f.seminarId, firstName: f.first, middleName: f.middle, lastName: f.last, phone: f.phone, email: f.email, amount: f.amount, paymentMethod: f.method || "cash", selectedDayIds: f.dayId ? [f.dayId] : [], sendTicketEmail: true }),
    });
    setBusy(false);
    if (!res.ok) return setStatus({ t: data.error || data.message || `Registration failed (HTTP ${res.status})`, tone: "err" });
    const cap = data.capacityNote ? " (Seminar was full — added as on-spot override.)" : "";
    if (data.paid) {
      return setStatus({ t: `${data.userIdString ? `${data.isNewUser ? "New ID" : "Doctor"} ${data.userIdString} · ` : ""}${data.applicationNo ? `Application ${data.applicationNo} · ` : ""}Ticket ${data.ticketId || "—"}${data.emailNote ? ` ${data.emailNote}` : ""}${cap}`, tone: "ok" });
    }
    if (data.paymentPending && data.payment) {
      const p = data.payment;
      setPay(p);
      setStatus({ t: `Registration saved for application ${data.applicationNo || data.registrationId}. Waiting for payment…${cap}`, tone: "info" });
      if (p.paymentType === "razorpay_checkout") openCheckout(p);
      else if (p.paymentUrl) window.open(p.paymentUrl, "_blank", "noopener");
      setPollMsg(p.message || (p.pollRequired ? "Waiting for payment confirmation…" : ""));
      if (p.pollRequired) startPoll(p.orderDbId);
      return;
    }
    setStatus({ t: data.message || "Registration saved.", tone: "ok" });
  }

  async function markUpi() {
    if (!pay?.orderDbId) return;
    const v = window.prompt("UPI payment received?\nEnter the UPI transaction ID / UTR (or leave blank), then OK to confirm.", "");
    if (v === null) return;
    const utr = String(v).replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40);
    const { res, data } = await api("/api/admin/payments/mark-upi-paid", user, { method: "POST", body: JSON.stringify({ orderDbId: pay.orderDbId, adminUserId: user.id, utr }) });
    if (!res.ok) return setStatus({ t: data.error || "Could not mark paid", tone: "err" });
    stopPoll(); setPay(null);
    setStatus({ t: data.message || "Marked paid.", tone: "ok" });
  }

  async function createLink() {
    if (!f.seminarId) return setStatus({ t: "Select a seminar.", tone: "err" });
    if (!f.email) return setStatus({ t: "Email is required — the private link is sent there.", tone: "err" });
    if (!f.userId && (!f.first || !f.last)) return setStatus({ t: "First and last name are required for a new participant.", tone: "err" });
    setLink({ loading: true });
    const { res, data } = await api("/api/pos/onspot-link", user, { method: "POST", body: JSON.stringify({ seminarId: f.seminarId, amount: f.amount, firstName: f.first, middleName: f.middle, lastName: f.last, phone: f.phone, email: f.email, userId: f.userId || null }) });
    if (!res.ok) return setLink({ error: data.error || "Could not create link" });
    setLink(data);
    setF((x) => ({ ...x, userId: "" }));
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E4D8C4] bg-[#F7F3EA] p-4">
        <p className="text-sm text-[#0B1F3A]"><b>Retail Store POS</b> — product search, customer, loyalty, gift cards, vouchers, cash / UPI / Razorpay / wallet, store pickup · hyperlocal · courier.</p>
        <a href="/pos" target="_blank" rel="noopener" className={btn}>Open Store POS</a>
      </div>

      <div className={card}>
        <h2 className={h2}>On-spot registration</h2>
        <p className="mb-3 text-xs text-[#5C5648]">Search by phone, name, email, doctor ID or application no., or register a new participant and collect payment.</p>
        <form onSubmit={search} className="flex flex-wrap gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Phone / name / email / doctor ID…" className={`${input} min-w-[200px] flex-1`} />
          <button className={btn}>Search</button>
        </form>
        {searchMsg && <p className="mt-3 text-sm text-[#5C5648]">{searchMsg}</p>}
        {results && results.length > 0 && (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b border-[#E4D8C4] bg-[#F7F3EA] text-[#6A1F1F]"><th className="px-3 py-2">Participant</th><th className="px-3 py-2">Contact</th><th className="px-3 py-2">Registrations</th><th /></tr></thead>
              <tbody>
                {results.map((u, i) => (
                  <tr key={i} className="border-b border-[#F1EADC] align-top">
                    <td className="px-3 py-2"><b>{u.name || "—"}</b><br /><small className="text-[#5C5648]">{u.userIdString}</small></td>
                    <td className="px-3 py-2 text-xs">{u.email || "—"}<br />{u.phone || "—"}</td>
                    <td className="px-3 py-2 text-xs">{(u.registrations || []).length ? u.registrations.map((r: any, j: number) => (
                      <div key={j} className="mb-1"><b>{r.seminarTitle || "Seminar"}</b><br />{r.applicationNo} · {r.status}{r.ticketId ? ` · Ticket ${r.ticketId}` : ""}</div>
                    )) : <span className="text-[#5C5648]">None</span>}</td>
                    <td className="px-3 py-2"><button type="button" className={btnMuted} onClick={() => pick(u)}>Use</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className={card}>
        <h2 className={h2}>Register &amp; collect payment</h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <select value={f.seminarId} onChange={(e) => setF({ ...f, seminarId: e.target.value, dayId: "" })} className={input}>
            <option value="">Select seminar</option>
            {seminars.map((s) => <option key={s.id} value={s.id}>{s.title}{s.schedule_label ? ` — ${s.schedule_label}` : ""}</option>)}
          </select>
          <select value={f.dayId} onChange={set("dayId")} className={input} title="Ticket days">
            <option value="">All days</option>
            {(sem?.days || []).map((d: any, i: number) => <option key={d.id ?? i} value={d.id ?? i}>{d.label || d.title || d.date || `Day ${i + 1}`}</option>)}
          </select>
          <input type="number" min={0} value={f.amount} onChange={set("amount")} placeholder="Amount (₹, blank = seminar fee)" className={input} />
          <input value={f.first} onChange={set("first")} placeholder="First name" className={input} />
          <input value={f.middle} onChange={set("middle")} placeholder="Middle name (optional)" className={input} />
          <input value={f.last} onChange={set("last")} placeholder="Last name" className={input} />
          <input type="tel" value={f.phone} onChange={set("phone")} placeholder="Phone" className={input} />
          <input type="email" value={f.email} onChange={set("email")} placeholder="Email" className={input} />
          <select value={f.method} onChange={set("method")} className={input}>
            {methods.length ? methods.map((m) => <option key={m.id} value={m.id} disabled={m.disabled}>{m.label || m.id}</option>) : <option value="cash">Cash</option>}
          </select>
        </div>
        {method?.description && <p className="mt-2 text-xs text-[#5C5648]">{method.description}</p>}
        {f.userId && <p className="mt-2 text-xs font-semibold text-[#6A1F1F]">Using existing participant #{f.userId} · <button type="button" className="underline" onClick={() => setF({ ...f, userId: "" })}>clear</button></p>}
        <button type="button" className={`${btn} mt-3`} onClick={register} disabled={busy}>Register &amp; collect payment</button>
        <Msg text={status.t} tone={status.tone} />
        {pay?.qrImageUrl && (
          <div className="mt-3 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pay.qrImageUrl} alt="Payment QR" className="mx-auto max-w-[220px] rounded-lg border border-[#CBD5E1]" />
            <p className="mt-1 text-sm">Amount: ₹{pay.amount} — Order {pay.orderIdString}</p>
          </div>
        )}
        {pollMsg && <p className="mt-2 text-xs text-[#5C5648]">{pollMsg}</p>}
        {pay?.manualConfirm && <button type="button" className={`${btnMuted} mt-2`} onClick={markUpi}>UPI received — mark paid</button>}

        {role !== "desk_staff" && (
          <div className="mt-5 border-t border-[#E4D8C4] pt-4">
            <h3 className="mb-1 text-sm font-bold text-[#0B1F3A]">Or email a private 1-hour registration link</h3>
            <p className="mb-2 text-xs text-[#5C5648]">Uses the details entered above; the link is sent to the email.</p>
            <button type="button" className={btnMuted} onClick={createLink}>Create &amp; email 1-hour link</button>
            {link?.loading && <p className="mt-2 text-sm">Creating link…</p>}
            {link?.error && <Msg text={link.error} tone="err" />}
            {link?.url && (
              <div className="mt-2 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-3">
                <p className="mb-1 text-sm font-semibold text-[#15803D]">{link.emailQueued ? `Link emailed to ${f.email}` : "Link created (email not queued)"}{link.expiresAt ? ` · expires ${new Date(link.expiresAt).toLocaleTimeString()}` : ""}</p>
                <input readOnly value={link.url} onClick={(e) => (e.target as HTMLInputElement).select()} className={input} />
                <button type="button" className={`${btnMuted} mt-2`} onClick={() => navigator.clipboard?.writeText(link.url)}>Copy link</button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function StaffBookOrderModal({ user, orderId, onClose, onChanged }: { user: PortalUser; orderId: string | number; onClose: () => void; onChanged: () => void }) {
  const [o, setO] = useState<any>(null);
  const [err, setErr] = useState("");
  async function load() {
    const { res, data } = await api(`/api/staff/book-sales/orders/${orderId}`, user);
    if (!res.ok) return setErr(data.error || "Could not load order");
    setO(data.order || {});
  }
  useEffect(() => { load(); }, [orderId]);
  async function cancelLine(lineId: any) {
    const reason = window.prompt("Reason for cancelling this line?", "");
    if (reason === null) return;
    const { res, data } = await api(`/api/staff/book-sales/orders/${orderId}/items/${lineId}/cancel`, user, { method: "POST", body: JSON.stringify({ actingStaffId: user.id, reason }) });
    if (!res.ok) return setErr(data.error || "Cancel failed");
    load(); onChanged();
  }
  async function confirm() {
    const { res, data } = await api(`/api/staff/book-sales/orders/${orderId}/confirm`, user, { method: "POST", body: JSON.stringify({ actingStaffId: user.id }) });
    if (!res.ok) return setErr(data.error || "Confirm failed");
    load(); onChanged();
  }
  const open = o && !["fulfilled", "delivered", "cancelled"].includes(o.status);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between"><h2 className="font-serif text-lg font-bold text-[#0B1F3A]">Order detail</h2><button type="button" className={btnMuted} onClick={onClose}>×</button></div>
        {err && <Msg text={err} tone="err" />}
        {!o && !err && <p className="text-sm">Loading…</p>}
        {o && (
          <>
            <p className="text-sm"><b>{o.orderCode}</b> · {o.status}</p>
            {(o.customerName || o.phone || o.email) && <p className="mt-1 text-xs text-[#5C5648]">{[o.customerName, o.phone, o.email].filter(Boolean).join(" · ")}</p>}
            {(o.items || []).length > 0 && (
              <table className="my-3 w-full text-left text-sm">
                <thead><tr className="border-b border-[#E4D8C4] bg-[#F7F3EA] text-[#6A1F1F]"><th className="px-2 py-1.5">Book</th><th className="px-2 py-1.5">Lang</th><th className="px-2 py-1.5">Qty</th><th className="px-2 py-1.5">₹</th><th /></tr></thead>
                <tbody>
                  {o.items.map((it: any) => {
                    const cancelled = (it.lineStatus || "active") === "cancelled";
                    return (
                      <tr key={it.id} className={`border-b border-[#F1EADC] ${cancelled ? "text-[#94A3B8] line-through" : ""}`}>
                        <td className="px-2 py-1.5">{it.bookTitle || it.bookId}</td><td className="px-2 py-1.5">{it.languageLabel || it.language}</td><td className="px-2 py-1.5">{it.qty}</td><td className="px-2 py-1.5">{Number(it.lineTotal || 0).toFixed(0)}</td>
                        <td className="px-2 py-1.5">{!cancelled && open && <button type="button" className="rounded bg-[#B91C1C] px-2 py-0.5 text-xs font-bold text-white" onClick={() => cancelLine(it.id)}>Cancel</button>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
            {o.total != null && <p className="text-sm font-bold">Total ₹{Number(o.total).toLocaleString("en-IN")}</p>}
            {o.status === "awaiting_confirmation" && <button type="button" className={`${btn} mt-3`} onClick={confirm}>Confirm order</button>}
          </>
        )}
      </div>
    </div>
  );
}

const CONTACT_STATUSES = ["not_contacted", "called", "answered", "not_answered", "call_back_requested", "payment_link_sent", "payment_completed", "not_interested", "wrong_number", "other"];

export function StaffContactCenter({ user }: { user: PortalUser }) {
  const [rows, setRows] = useState<any[]>([]);
  const [err, setErr] = useState("");
  const [sel, setSel] = useState<any>(null);
  const [hist, setHist] = useState<any[]>([]);
  const [form, setForm] = useState({ status: "not_contacted", followUpAt: "", reason: "", notes: "" });
  const [msg, setMsg] = useState("");

  async function load() {
    const { res, data } = await api("/api/staff/contact-center", user);
    if (!res.ok) return setErr(data.error || "Unable to load contacts");
    setRows(data.contacts || []);
  }
  useEffect(() => { load(); }, []);

  async function openRow(x: any) {
    setSel(x); setMsg(""); setHist([]);
    const { res, data } = await api(`/api/staff/contact-center/${x.id}/history`, user);
    const h = res.ok ? data.history || [] : [];
    setHist(h);
    const c = h[0] || {};
    setForm({ status: c.status || "not_contacted", followUpAt: c.follow_up_at ? String(c.follow_up_at).slice(0, 16) : "", reason: c.reason || "", notes: "" });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const { res, data } = await api(`/api/staff/contact-center/${sel.id}`, user, { method: "POST", body: JSON.stringify({ status: form.status, reason: form.reason.trim(), notes: form.notes.trim(), followUpAt: form.followUpAt || null }) });
    if (!res.ok) return setMsg(data.error || "Save failed");
    setMsg("Saved");
    openRow(sel); load();
  }

  return (
    <div className={card}>
      <h2 className={h2}>Contact Center ({rows.length})</h2>
      {err && <Msg text={err} tone="err" />}
      {!err && rows.length === 0 && <p className="py-8 text-center text-sm text-[#5C5648]">No assigned applicants.</p>}
      {rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-[#E4D8C4] bg-[#F7F3EA] text-[#6A1F1F]"><th className="px-3 py-2">Applicant</th><th className="px-3 py-2">Seminar</th><th className="px-3 py-2">Phone</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Follow-up</th><th /></tr></thead>
            <tbody>
              {rows.map((x, i) => (
                <tr key={x.id ?? i} className="border-b border-[#F1EADC]">
                  <td className="px-3 py-2">{[x.first_name, x.last_name].filter(Boolean).join(" ")}<br /><small className="text-[#5C5648]">{x.application_no || x.user_id_string}</small></td>
                  <td className="px-3 py-2">{x.seminar_title}</td>
                  <td className="px-3 py-2">{x.phone || x.whatsapp_no ? <a className="text-[#8F2D2D] underline" href={`tel:${x.phone || x.whatsapp_no}`}>{x.phone || x.whatsapp_no}</a> : "—"}</td>
                  <td className="px-3 py-2">{String(x.contact_status || x.status || "not_contacted").replaceAll("_", " ")}</td>
                  <td className="px-3 py-2 text-xs">{x.follow_up_at ? new Date(x.follow_up_at).toLocaleString("en-IN") : "—"}</td>
                  <td className="px-3 py-2"><button type="button" className={btnMuted} onClick={() => openRow(x)}>Contact</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {sel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setSel(null)}>
          <form onSubmit={save} className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between"><h2 className="font-serif text-lg font-bold text-[#0B1F3A]">Contact Applicant</h2><button type="button" className={btnMuted} onClick={() => setSel(null)}>×</button></div>
            <div className="mb-3 rounded-xl bg-[#F7F3EA] p-3 text-sm">
              <b>{[sel.first_name, sel.last_name].filter(Boolean).join(" ")}</b> · {sel.application_no || sel.user_id_string}<br />
              Current status: {(hist[0]?.status || "not_contacted").replaceAll("_", " ")} · Last contact: {hist[0]?.created_at ? new Date(hist[0].created_at).toLocaleString("en-IN") : "—"}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold">Status<select required value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={`${input} mt-1`}>{CONTACT_STATUSES.map((s) => <option key={s} value={s}>{s.replaceAll("_", " ")}</option>)}</select></label>
              <label className="text-xs font-semibold">Follow-up date/time<input type="datetime-local" value={form.followUpAt} onChange={(e) => setForm({ ...form, followUpAt: e.target.value })} className={`${input} mt-1`} /></label>
            </div>
            <label className="mt-3 block text-xs font-semibold">Reason<input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Reason for current status" className={`${input} mt-1`} /></label>
            <label className="mt-3 block text-xs font-semibold">Notes<textarea rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={`${input} mt-1`} /></label>
            <button className={`${btn} mt-3`}>Save contact</button>
            <Msg text={msg} tone={msg === "Saved" ? "ok" : "err"} />
            <h3 className="mb-2 mt-5 text-sm font-bold">History</h3>
            {hist.length === 0 ? <p className="text-xs text-[#5C5648]">No contact history yet.</p> : (
              <div className="space-y-2">{hist.map((h, i) => (
                <div key={i} className="rounded-lg border border-[#E4D8C4] p-2 text-xs">
                  <b>{String(h.status || "").replaceAll("_", " ")}</b> · {h.created_at ? new Date(h.created_at).toLocaleString("en-IN") : ""}{h.staff_name ? ` · ${h.staff_name}` : ""}
                  {h.reason && <div>Reason: {h.reason}</div>}{h.notes && <div>Notes: {h.notes}</div>}
                </div>
              ))}</div>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
