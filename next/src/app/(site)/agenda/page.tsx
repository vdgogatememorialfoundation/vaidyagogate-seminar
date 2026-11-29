import { fetchSiteCms } from "@/lib/seminar-api";
import AgendaClient, { type ScheduleSession } from "@/components/AgendaClient";

export const dynamic = "force-dynamic";

async function fetchEventSchedules(): Promise<ScheduleSession[]> {
  try {
    const base = process.env.SEMINAR_API_ORIGIN || "http://127.0.0.1:3000";
    const res = await fetch(`${base}/api/event-schedules`, { cache: "no-store" });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export default async function AgendaPage() {
  const [cms, sessions] = await Promise.all([fetchSiteCms(), fetchEventSchedules()]);
  const schedMeta = (cms as any)?.schedulePage || {};

  return (
    <AgendaClient
      sessions={sessions}
      pageTitle={schedMeta.title || "Event Agenda & Schedule"}
      pageSubtitle={schedMeta.subtitle || "Sessions, speakers, and timings"}
    />
  );
}
