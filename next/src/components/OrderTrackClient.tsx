"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Loader2, Package, Search, Truck, MapPin, CheckCircle2 } from "lucide-react";
import { readDoctorUser } from "@/lib/seminar-api";
import VgmfVerticalPipeline, { type VgmfStage } from "@/components/tracking/VgmfVerticalPipeline";

function buildOrderStages(order: any): { stages: VgmfStage[]; failed: boolean } {
  const st = String(order?.status || order?.shipment_status || "placed").toLowerCase();
  const failed = /cancel|fail|return|rto|refund/.test(st);
  const delivered = /deliver|picked|complet/.test(st);
  const inTransit = delivered || /transit|out_for_delivery|ship|dispatch|manifest/.test(st);
  const confirmed = inTransit || /confirm|paid|pack|accept|process/.test(st);

  const fmt = (d?: string | null) =>
    d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";

  if (failed) {
    return {
      failed: true,
      stages: [
        { id: "placed", label: "Order Placed", time: fmt(order?.created_at || order?.payment_date), reached: true },
        { id: "failed", label: st.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()), badge: "Stopped", reached: true, active: true, failed: true },
      ],
    };
  }

  return {
    failed: false,
    stages: [
      { id: "placed", label: "Order Placed", caption: `Order ${order?.order_id_string || order?.order_no || order?.id || ""}`, time: fmt(order?.created_at || order?.payment_date), reached: true, active: !confirmed },
      { id: "confirmed", label: "Order Confirmed & Packed", caption: confirmed ? "Verified by VGMF Book Desk" : "Awaiting confirmation", badge: confirmed ? "Confirmed" : undefined, reached: confirmed, active: confirmed && !inTransit },
      { id: "shipped", label: "Dispatched / In Transit", caption: order?.awb || order?.tracking_number ? `AWB: ${order.awb || order.tracking_number} (${order.courier || "Courier"})` : "Handed over to courier partner", reached: inTransit, active: inTransit && !delivered },
      { id: "delivered", label: "Delivered", caption: delivered ? "Successfully delivered" : "Estimated delivery updates appear here", badge: delivered ? "Delivered" : undefined, reached: delivered, active: delivered },
    ],
  };
}

export default function OrderTrackClient({ title, subtitle }: { title: string; subtitle: string }) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [myOrders, setMyOrders] = useState<any[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const u = readDoctorUser();
    if (!u) return;
    const uid = Number(u.id || u.user_id || 0);
    if (!uid) return;
    fetch(`/api/doctor/orders/${uid}`, { credentials: "include" })
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => setMyOrders(Array.isArray(d) ? d : d?.orders || []))
      .catch(() => {});
  }, []);

  async function handleTrack(e: React.FormEvent) {
    e.preventDefault();
    const q = code.trim();
    if (!q) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const urls = [
        `/api/public/book-orders/track/${encodeURIComponent(q)}`,
        `/api/public/shipments/track/${encodeURIComponent(q)}`,
      ];
      let found = null;
      for (const u of urls) {
        const res = await fetch(u).catch(() => null);
        if (res && res.ok) {
          found = await res.json();
          break;
        }
      }
      if (found) {
        setResult(found);
      } else {
        setError("Order or shipment not found. Check your Order ID / AWB number, or sign in to view your orders below.");
      }
    } catch {
      setError("Could not reach tracking server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F8FAFC] pb-20">
      <section className="border-b border-slate-200/80 bg-gradient-to-br from-white via-[#F8FAFC] to-[#EFF6FF] py-12 text-ink">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-burgundy/20 bg-burgundy/5 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-burgundy">
            <Truck className="h-3.5 w-3.5" /> VGMF Shipment &amp; Order Tracker
          </span>
          <h1 className="mt-4 font-serif text-3xl font-bold text-ink sm:text-5xl">{title}</h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-600 sm:text-base">{subtitle}</p>

          <form onSubmit={handleTrack} className="mx-auto mt-7 flex max-w-xl flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Enter Order ID, AWB, or Tracking Number..."
                className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-10 pr-4 text-sm text-ink shadow-2xs outline-none focus:border-burgundy"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-burgundy px-6 py-3 text-sm font-bold text-white shadow-xs hover:bg-burgundy-dark disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Package className="h-4 w-4" />}
              Track Now
            </button>
          </form>
        </div>
      </section>

      <section className="mx-auto max-w-4xl space-y-8 px-4 pt-10 sm:px-6">
        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-semibold text-red-700">
            {error}
          </div>
        )}

        {result && (
          <div className="rounded-3xl border border-blue-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div>
                <span className="font-mono text-xs font-bold text-burgundy">
                  {result.order_id_string || result.order_no || result.awb || code}
                </span>
                <h2 className="mt-0.5 font-serif text-xl font-bold text-ink">
                  {result.customer_name || result.item_name || "Shipment Status"}
                </h2>
              </div>
              {result.courier && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-bold text-burgundy">
                  <MapPin className="h-3.5 w-3.5" /> {result.courier}
                </span>
              )}
            </div>
            <VgmfVerticalPipeline {...buildOrderStages(result)} />
          </div>
        )}

        {myOrders.length > 0 && (
          <div>
            <h2 className="font-serif text-2xl font-bold text-ink">Your Recent Orders ({myOrders.length})</h2>
            <div className="mt-4 space-y-4">
              {myOrders.slice(0, 10).map((ord: any) => (
                <div key={ord.id || ord.order_id_string} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <span className="font-mono text-xs font-bold text-burgundy">
                        {ord.order_id_string || `Order #${ord.id}`}
                      </span>
                      <p className="font-serif text-lg font-bold text-ink">
                        {ord.seminar_title || ord.item_name || "VGMF Order"}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" /> ₹{ord.amount || ord.total_amount || 0}
                    </span>
                  </div>
                  <VgmfVerticalPipeline {...buildOrderStages(ord)} />
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center text-xs text-slate-600">
          Looking for your Seminar or Case Presentation application status?{" "}
          <Link href="/doctor?tab=applications" className="font-bold text-burgundy hover:underline">
            Open Application Tracker →
          </Link>
        </div>
      </section>
    </main>
  );
}
