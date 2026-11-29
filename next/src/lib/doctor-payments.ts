"use client";

export type PayOutcome =
  | { kind: "paid" | "manual" | "redirect" | "opened" | "dismissed"; message: string }
  | { kind: "qr"; message: string; qrImageUrl: string; amount?: number }
  | { kind: "error"; message: string };

declare global {
  interface Window {
    Razorpay?: any;
  }
}

function loadRazorpay(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const existing = document.querySelector<HTMLScriptElement>("script[data-razorpay-checkout]");
    const s = existing || document.createElement("script");
    s.addEventListener("load", () => resolve());
    s.addEventListener("error", () => reject(new Error("Could not load Razorpay checkout. Check your internet connection.")));
    if (!existing) {
      s.src = "https://checkout.razorpay.com/v1/checkout.js";
      s.async = true;
      s.setAttribute("data-razorpay-checkout", "1");
      document.head.appendChild(s);
    }
  });
}

function submitFormPost(fp: { action: string; method?: string; fields?: Record<string, string> }) {
  const f = document.createElement("form");
  f.method = fp.method || "POST";
  f.action = fp.action;
  Object.entries(fp.fields || {}).forEach(([k, v]) => {
    const i = document.createElement("input");
    i.type = "hidden";
    i.name = k;
    i.value = String(v ?? "");
    f.appendChild(i);
  });
  document.body.appendChild(f);
  f.submit();
}

async function logFailure(body: Record<string, unknown>) {
  fetch("/api/payments/log-attempt", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: "failed", ...body }),
  }).catch(() => {});
}

export async function getPaymentOptions(): Promise<any[]> {
  try {
    const r = await fetch("/api/payments/options", { cache: "no-store" });
    const d = await r.json();
    return Array.isArray(d?.options) ? d.options : [];
  } catch {
    return [];
  }
}

export async function cancelPendingPayment(registrationId: number, userId: number) {
  const r = await fetch("/api/payments/cancel-pending", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ registrationId, userId }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Could not cancel the payment attempt.");
  return d.message || "Cancelled.";
}

export async function startSeminarPayment(opts: {
  registrationId: number;
  userId: number;
  applicationNo?: string;
  amount?: number;
  methodId?: string;
  user?: { first_name?: string; last_name?: string; email?: string; phone?: string };
  cancelPending?: boolean;
  onSettled?: (o: PayOutcome) => void;
}): Promise<PayOutcome> {
  const { registrationId, userId, applicationNo, amount, user } = opts;
  let methodId = opts.methodId;
  if (!methodId) {
    const options = await getPaymentOptions();
    methodId = options[0]?.id;
  }
  if (!methodId) return { kind: "error", message: "No payment method is available right now. Please contact the seminar office." };

  let result: any = {};
  try {
    const res = await fetch("/api/payments/process", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ registrationId, userId, methodId, paymentOption: methodId, cancelPending: !!opts.cancelPending }),
    });
    result = await res.json().catch(() => ({}));
    if (!res.ok || !result.success) {
      const msg = result.error || result.message || "Payment could not be started.";
      logFailure({ userId, registrationId, applicationNo, gateway: methodId, amount, errorDescription: msg, metadata: { phase: "init_client" } });
      if (String(msg).includes("already in progress") && !opts.cancelPending) {
        if (window.confirm(`${msg}\n\nCancel the pending attempt and start again?`)) {
          return startSeminarPayment({ ...opts, methodId, cancelPending: true });
        }
      }
      return { kind: "error", message: msg };
    }
  } catch (e: any) {
    return { kind: "error", message: e?.message || "Payment could not be started. Refresh the page and try again." };
  }

  if (result.paid) return { kind: "paid", message: result.message || "Payment recorded." };
  if (result.paymentType === "dqr" && result.qrImageUrl) {
    return { kind: "qr", qrImageUrl: result.qrImageUrl, amount: result.amount, message: result.message || "Payment confirms automatically after you scan and pay." };
  }
  if (result.paymentType === "razorpay_checkout" || result.gateway === "razorpay") {
    const order = result.razorpayOrder || result.order;
    const key = result.keyId || result.key_id || order?.key_id;
    if (!key || !order?.id) return { kind: "error", message: result.error || "Online payment could not be started. Please refresh and try again." };
    try {
      await loadRazorpay();
    } catch (e: any) {
      return { kind: "error", message: e.message };
    }
    const payOpt = methodId || (result.mode ? `razorpay:${result.mode}` : "razorpay:live");
    const rzp = new window.Razorpay({
      key,
      amount: order.amount || result.amount,
      currency: order.currency || result.currency || "INR",
      name: "Vaidya Gogate Memorial Foundation National Seminar",
      description: "Seminar Registration",
      order_id: order.id,
      prefill: {
        name: [user?.first_name, user?.last_name].filter(Boolean).join(" "),
        email: user?.email || "",
        contact: user?.phone || "",
      },
      theme: { color: "#8F2D2D" },
      handler: async (resp: any) => {
        try {
          const r = await fetch("/api/verify-payment", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              registrationId,
              userId,
              paymentOption: payOpt,
              razorpay_order_id: resp.razorpay_order_id,
              razorpay_payment_id: resp.razorpay_payment_id,
              razorpay_signature: resp.razorpay_signature,
            }),
          });
          const v = await r.json().catch(() => ({}));
          opts.onSettled?.(
            v.success
              ? { kind: "paid", message: v.message || "Payment successful. Your e-ticket is under Participant tickets." }
              : { kind: "error", message: v.error || "Payment verification failed." }
          );
        } catch {
          opts.onSettled?.({ kind: "error", message: "Payment verification failed. Contact the seminar office with your payment receipt." });
        }
      },
      modal: { ondismiss: () => opts.onSettled?.({ kind: "dismissed", message: "Payment window closed." }) },
    });
    rzp.on("payment.failed", (resp: any) => {
      logFailure({
        userId,
        registrationId,
        orderDbId: result.orderDbId,
        applicationNo,
        gateway: "razorpay",
        mode: result.mode,
        amount: result.amount,
        error: resp?.error,
        razorpay_order_id: resp?.error?.metadata?.order_id,
        razorpay_payment_id: resp?.error?.metadata?.payment_id,
      });
      opts.onSettled?.({ kind: "error", message: resp?.error?.description || "Payment failed or was cancelled. You can try again." });
    });
    rzp.open();
    return { kind: "opened", message: "Payment window opened." };
  }
  if (result.formPost?.action) {
    submitFormPost(result.formPost);
    return { kind: "redirect", message: result.message || "Redirecting to the payment page…" };
  }
  const url = result.paymentUrl || (result.easebuzzAccessKey ? `https://pay.easebuzz.in/pay/${encodeURIComponent(result.easebuzzAccessKey)}` : "");
  if (url) {
    window.location.href = url;
    return { kind: "redirect", message: result.message || "Redirecting to the payment page…" };
  }
  if (result.paymentType === "manual_gateway" || result.manualConfirm) {
    return { kind: "manual", message: result.message || "Payment request recorded. Your e-ticket will appear once our team confirms receipt." };
  }
  return { kind: "manual", message: result.message || "Payment request created." };
}
