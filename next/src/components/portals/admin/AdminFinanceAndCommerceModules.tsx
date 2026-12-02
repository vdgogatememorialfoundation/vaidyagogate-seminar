"use client";

import { useState } from "react";
import { IndianRupee, Search, RefreshCw, Truck, Package } from "lucide-react";
import { PortalUser, portalHeaders } from "../PortalAuthHelper";
import { AdminCard, AdminDataTable, StatusPill, formatDate, formatInr, useAdminEndpoint } from "./AdminApiPrimitives";

interface Props {
  tab: string;
  user: PortalUser;
  orders: any[];
  onRefreshCore: () => void;
  onToast: (msg: string) => void;
}

export default function AdminFinanceAndCommerceModules({ tab, user, orders, onRefreshCore, onToast }: Props) {
  const [posQuery, setPosQuery] = useState("");
  const [posUser, setPosUser] = useState<any>(null);
  const [rzpQuery, setRzpQuery] = useState("");
  const [rzpResult, setRzpResult] = useState<any>(null);

  const enriched = useAdminEndpoint(tab === "admin-payments" ? "/api/admin/payments/enriched-orders" : null, user);
  const txns = useAdminEndpoint(tab === "transactions" ? "/api/admin/transactions" : null, user);
  const cancellations = useAdminEndpoint(tab === "cancellation-review" ? "/api/admin/cancellation-requests" : null, user);
  const bookOrders = useAdminEndpoint(
    ["book-sales", "commerce-pos", "commerce-desk", "commerce-book", "commerce-track", "commerce-returns", "commerce-labels"].includes(tab)
      ? "/api/admin/book-sales/orders"
      : null,
    user
  );
  const bookInv = useAdminEndpoint(tab === "book-sales" ? "/api/admin/book-sales/inventory" : null, user);
  const commerceOrders = useAdminEndpoint(
    ["commerce-pos", "commerce-desk", "commerce-book", "commerce-track", "commerce-returns", "commerce-labels"].includes(tab)
      ? "/api/admin/commerce/orders"
      : null,
    user
  );
  const shopConfig = useAdminEndpoint(tab === "commerce-settings" ? "/api/admin/commerce/config" : null, user);
  const bookConfig = useAdminEndpoint(tab === "commerce-settings" ? "/api/admin/book-sales/config" : null, user);
  const pickups = useAdminEndpoint(tab === "commerce-book" ? "/api/admin/book-sales/shiprocket/pickup-locations" : null, user);

  async function lookupRzp(e: React.FormEvent) {
    e.preventDefault();
    if (!rzpQuery.trim()) return;
    const res = await fetch(`/api/admin/payments/razorpay/lookup?q=${encodeURIComponent(rzpQuery.trim())}`, {
      headers: portalHeaders(user),
    });
    const d = await res.json().catch(() => ({}));
    setRzpResult(d);
  }

  async function lookupPosUser(e: React.FormEvent) {
    e.preventDefault();
    if (!posQuery.trim()) return;
    const res = await fetch(`/api/admin/pos/lookup-user?q=${encodeURIComponent(posQuery.trim())}`, {
      headers: portalHeaders(user),
    });
    const d = await res.json().catch(() => ({}));
    setPosUser(d);
  }

  async function decideCancellation(id: number, action: "approve" | "reject") {
    const res = await fetch(`/api/admin/cancellation-requests/${id}/resolve`, {
      method: "POST",
      headers: portalHeaders(user),
      body: JSON.stringify({ status: action === "approve" ? "approved" : "rejected", decision: action }),
    });
    const d = await res.json().catch(() => ({}));
    onToast(res.ok ? (d?.message || `Cancellation #${id} ${action}d.`) : (d?.error || "Action failed."));
    cancellations.reload();
  }

  async function pollCourierTracks() {
    const res = await fetch("/api/admin/book-sales/poll-courier-tracks", { method: "POST", headers: portalHeaders(user) });
    const d = await res.json().catch(() => ({}));
    onToast(d?.message || (res.ok ? "Courier tracking polled." : "Polling failed."));
    bookOrders.reload();
  }

  if (tab === "orders" || tab === "admin-payments") {
    const list = tab === "admin-payments" && enriched.rows.length ? enriched.rows : orders;
    return (
      <div className="space-y-5">
        <AdminCard
          title={tab === "admin-payments" ? "Payments Module (Enriched Orders & Razorpay Lookup)" : `Payments & Orders (${list.length})`}
          subtitle="All amounts in Indian Rupees (₹)."
        >
          <form onSubmit={lookupRzp} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={rzpQuery}
              onChange={(e) => setRzpQuery(e.target.value)}
              placeholder="Lookup Razorpay Payment ID (pay_...) or Order ID..."
              className="flex-1 min-w-[220px] rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs"
            />
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-bold text-white hover:bg-[#0D5C4D]">
              <Search className="h-3.5 w-3.5" /> Razorpay Lookup
            </button>
          </form>
          {rzpResult && (
            <pre className="max-h-48 overflow-auto rounded-xl border border-[#D1E7E0] bg-[#F0FDFA] p-3 text-[11px]">{JSON.stringify(rzpResult, null, 2)}</pre>
          )}
          <AdminDataTable
            rows={list}
            loading={tab === "admin-payments" ? enriched.loading : false}
            onReload={tab === "admin-payments" ? enriched.reload : onRefreshCore}
            columns={[
              { key: "order", label: "Order / Ref", render: (r) => <span className="font-mono font-bold text-[#0F766E]">{r.order_no || r.razorpay_order_id || `#${r.id}`}</span> },
              { key: "delegate", label: "Delegate", render: (r) => r.full_name || r.applicant_name || r.email || `User #${r.user_id}` },
              { key: "amount", label: "Amount (₹)", render: (r) => <strong>{formatInr(r.amount || r.total_amount)}</strong> },
              { key: "payment_id", label: "Payment ID", render: (r) => <span className="font-mono text-[11px] text-[#475569]">{r.razorpay_payment_id || r.payment_id || "-"}</span> },
              { key: "status", label: "Status", render: (r) => <StatusPill value={r.status || "pending"} /> },
              { key: "created_at", label: "Date", render: (r) => formatDate(r.created_at) },
            ]}
          />
        </AdminCard>
      </div>
    );
  }

  if (tab === "transactions") {
    const rows = txns.rows.length ? txns.rows : orders;
    return (
      <AdminCard title="Transactions Ledger (₹)" subtitle="Complete payment & gateway transaction history.">
        <AdminDataTable
          rows={rows}
          loading={txns.loading}
          error={txns.error}
          onReload={txns.reload}
          columns={[
            { key: "id", label: "Txn ID", render: (r) => <span className="font-mono font-bold text-[#0F766E]">{r.transaction_id || r.razorpay_payment_id || `#${r.id}`}</span> },
            { key: "user", label: "User", render: (r) => r.full_name || r.email || `User #${r.user_id}` },
            { key: "amount", label: "Amount (₹)", render: (r) => <strong>{formatInr(r.amount || r.total_amount)}</strong> },
            { key: "gateway", label: "Method", render: (r) => r.gateway || r.payment_method || "Razorpay" },
            { key: "status", label: "Status", render: (r) => <StatusPill value={r.status || "paid"} /> },
            { key: "created_at", label: "Date", render: (r) => formatDate(r.created_at) },
          ]}
        />
      </AdminCard>
    );
  }

  if (tab === "cancellation-review") {
    return (
      <AdminCard title="Cancellation Review Queue" subtitle="Approve or reject delegate cancellation requests.">
        <AdminDataTable
          rows={cancellations.rows}
          loading={cancellations.loading}
          error={cancellations.error}
          onReload={cancellations.reload}
          emptyText="No pending cancellation requests."
          columns={[
            { key: "id", label: "Req #", render: (r) => <span className="font-mono font-bold text-[#0F766E]">#{r.id}</span> },
            { key: "user", label: "Delegate", render: (r) => r.full_name || r.email || `User #${r.user_id}` },
            { key: "reason", label: "Reason", render: (r) => r.reason || "-" },
            { key: "status", label: "Status", render: (r) => <StatusPill value={r.status || "pending"} /> },
            {
              key: "actions",
              label: "Decision",
              render: (r) => (
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => decideCancellation(r.id, "approve")} className="rounded-lg bg-[#0F766E] px-2.5 py-1 text-[11px] font-bold text-white">Approve</button>
                  <button type="button" onClick={() => decideCancellation(r.id, "reject")} className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700">Reject</button>
                </div>
              ),
            },
          ]}
        />
      </AdminCard>
    );
  }

  if (tab === "refund-tracking") {
    const refunded = orders.filter((o) => /refund/i.test(String(o.status || "")) || Number(o.refunded_amount || 0) > 0);
    return (
      <AdminCard title={`Refund Tracking (${refunded.length})`} subtitle="All processed and pending Razorpay/UPI refunds in ₹.">
        <AdminDataTable
          rows={refunded}
          onReload={onRefreshCore}
          emptyText="No refunded orders found."
          columns={[
            { key: "order", label: "Order", render: (r) => <span className="font-mono font-bold text-[#0F766E]">{r.order_no || `#${r.id}`}</span> },
            { key: "user", label: "Delegate", render: (r) => r.full_name || r.email || "-" },
            { key: "amount", label: "Order Total", render: (r) => formatInr(r.amount || r.total_amount) },
            { key: "refund", label: "Refunded", render: (r) => <strong>{formatInr(r.refunded_amount || r.amount)}</strong> },
            { key: "status", label: "Status", render: (r) => <StatusPill value={r.status || "refunded"} /> },
          ]}
        />
      </AdminCard>
    );
  }

  if (tab === "pos") {
    return (
      <AdminCard title="On-Spot Registration & Payment POS" subtitle="Lookup a walk-in delegate to issue an on-spot pass or verify payment.">
        <form onSubmit={lookupPosUser} className="flex gap-2">
          <input
            type="text"
            value={posQuery}
            onChange={(e) => setPosQuery(e.target.value)}
            placeholder="Search delegate by email, phone, or name..."
            className="flex-1 rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs"
          />
          <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-bold text-white hover:bg-[#0D5C4D]">
            <IndianRupee className="h-3.5 w-3.5" /> Lookup Delegate
          </button>
        </form>
        {posUser && (
          <pre className="max-h-72 overflow-auto rounded-xl border border-[#D1E7E0] bg-[#F0FDFA] p-3 text-xs">{JSON.stringify(posUser, null, 2)}</pre>
        )}
      </AdminCard>
    );
  }

  if (tab === "book-sales") {
    return (
      <div className="space-y-5">
        <AdminCard
          title="Book Sales Inventory"
          right={
            <button type="button" onClick={pollCourierTracks} className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0D5C4D]">
              <RefreshCw className="h-3.5 w-3.5" /> Poll Courier Tracks
            </button>
          }
        >
          <AdminDataTable
            rows={bookInv.rows}
            loading={bookInv.loading}
            onReload={bookInv.reload}
            emptyText="No book inventory items."
            columns={[
              { key: "title", label: "Publication", render: (r) => <strong>{r.title || r.name || `Book #${r.id}`}</strong> },
              { key: "price", label: "Price (₹)", render: (r) => formatInr(r.price) },
              { key: "stock", label: "Stock", render: (r) => String(r.stock_qty ?? r.stock ?? "-") },
              { key: "status", label: "Status", render: (r) => <StatusPill value={r.active === 0 ? "inactive" : "active"} /> },
            ]}
          />
        </AdminCard>
        <AdminCard title={`Book Sales Orders (${bookOrders.rows.length})`}>
          <AdminDataTable
            rows={bookOrders.rows}
            loading={bookOrders.loading}
            onReload={bookOrders.reload}
            columns={[
              { key: "order_no", label: "Order", render: (r) => <span className="font-mono font-bold text-[#0F766E]">{r.order_no || `#${r.id}`}</span> },
              { key: "customer", label: "Customer", render: (r) => r.customer_name || r.full_name || r.phone || "-" },
              { key: "total", label: "Total (₹)", render: (r) => <strong>{formatInr(r.total_amount || r.amount)}</strong> },
              { key: "awb", label: "AWB / Courier", render: (r) => r.awb_code || r.tracking_number || r.courier_name || "-" },
              { key: "status", label: "Status", render: (r) => <StatusPill value={r.fulfillment_status || r.status || "pending"} /> },
            ]}
          />
        </AdminCard>
      </div>
    );
  }

  if (tab === "commerce-settings") {
    return (
      <AdminCard title="Shop & Commerce Configuration" subtitle="Live shipping, courier, and book-store settings.">
        <pre className="max-h-96 overflow-auto rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs">
          {JSON.stringify({ commerce: shopConfig.data, bookSales: bookConfig.data }, null, 2)}
        </pre>
      </AdminCard>
    );
  }

  // Commerce panels: POS, Desk, Schedule Pickup, Shipment Tracking, Returns, Labels
  const combinedOrders = commerceOrders.rows.length ? commerceOrders.rows : bookOrders.rows;
  const filteredCommerce =
    tab === "commerce-returns"
      ? combinedOrders.filter((o) => /return|replace|cancel|refund/i.test(JSON.stringify(o)))
      : tab === "commerce-track"
        ? combinedOrders.filter((o) => o.awb_code || o.tracking_number || o.courier_name)
        : combinedOrders;

  const titles: Record<string, string> = {
    "commerce-pos": "Order & Courier POS",
    "commerce-desk": "Order Desk",
    "commerce-book": "Schedule Courier Pickup",
    "commerce-track": "Shipment Tracking",
    "commerce-returns": "Returns & Replacements",
    "commerce-labels": "Shipping Labels",
  };

  return (
    <div className="space-y-5">
      <AdminCard
        title={titles[tab] || "Commerce Operations"}
        subtitle={`Live commerce orders (${filteredCommerce.length} matching records).`}
        right={
          <button type="button" onClick={pollCourierTracks} className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0D5C4D]">
            <Truck className="h-3.5 w-3.5" /> Sync Courier Status
          </button>
        }
      >
        {tab === "commerce-book" && pickups.rows.length > 0 && (
          <div className="rounded-xl border border-[#D1E7E0] bg-[#F0FDFA] p-3 text-xs">
            <p className="font-bold text-[#0D5C4D] flex items-center gap-1.5"><Package className="h-3.5 w-3.5" /> Configured Pickup Locations ({pickups.rows.length})</p>
            <p className="mt-1 text-[#475569]">{pickups.rows.map((p: any) => p.pickup_location || p.name || p.city).filter(Boolean).join(" · ")}</p>
          </div>
        )}
        <AdminDataTable
          rows={filteredCommerce}
          loading={commerceOrders.loading || bookOrders.loading}
          onReload={() => { commerceOrders.reload(); bookOrders.reload(); }}
          columns={[
            { key: "order_no", label: "Order #", render: (r) => <span className="font-mono font-bold text-[#0F766E]">{r.order_no || `#${r.id}`}</span> },
            { key: "customer", label: "Customer", render: (r) => r.customer_name || r.full_name || r.phone || "-" },
            { key: "city", label: "Destination", render: (r) => [r.city, r.state, r.pincode].filter(Boolean).join(", ") || "-" },
            { key: "amount", label: "Amount (₹)", render: (r) => <strong>{formatInr(r.total_amount || r.amount)}</strong> },
            { key: "awb", label: "AWB / Courier", render: (r) => r.awb_code || r.tracking_number || r.courier_name || "Not booked" },
            { key: "status", label: "Status", render: (r) => <StatusPill value={r.fulfillment_status || r.status || "pending"} /> },
          ]}
        />
      </AdminCard>
    </div>
  );
}
