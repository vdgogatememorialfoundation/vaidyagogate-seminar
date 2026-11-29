import { Wrench } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Scheduled maintenance — Vaidya Gogate Memorial Foundation", robots: { index: false } };

type Status = { headline?: string; message?: string; go_live_label?: string };

async function load(): Promise<Status> {
  try {
    const base = process.env.SEMINAR_API_ORIGIN || "http://127.0.0.1:3000";
    const res = await fetch(`${base}/api/public/maintenance-status`, { cache: "no-store" });
    return res.ok ? await res.json() : {};
  } catch {
    return {};
  }
}

export default async function MaintenancePage() {
  const s = await load();
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-cream px-4 py-16">
      <div className="w-full max-w-xl rounded-3xl border border-gold/40 bg-white p-8 text-center shadow-[0_10px_30px_rgba(11,31,58,0.08)] sm:p-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-paper text-burgundy">
          <Wrench className="h-6 w-6" />
        </div>
        <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">Scheduled maintenance</p>
        <h1 className="mt-2 font-serif text-3xl text-ink">{s.headline || "We will be back soon"}</h1>
        <p className="mt-4 leading-7 text-muted">
          {s.message || "The seminar portal is temporarily unavailable for scheduled upgrades."}
        </p>
        {s.go_live_label ? (
          <p className="mt-5 inline-block rounded-full border border-gold/40 bg-paper px-4 py-2 text-sm font-semibold text-burgundy">
            Expected back: {s.go_live_label}
          </p>
        ) : null}
        <p className="mt-6 text-sm text-muted">
          Meanwhile, visit <a href="https://vaidyagogate.org" className="font-semibold text-burgundy hover:underline">vaidyagogate.org</a>
        </p>
      </div>
    </main>
  );
}
