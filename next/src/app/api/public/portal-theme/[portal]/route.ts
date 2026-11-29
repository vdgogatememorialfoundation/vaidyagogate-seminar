import { PORTAL_THEME_TOKENS } from "@/lib/portal-theme";

const API = process.env.SEMINAR_API_ORIGIN || "http://127.0.0.1:3000";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ portal: string }> }) {
  const { portal } = await params;
  const upstream = await fetch(`${API}/api/public/portal-theme/${encodeURIComponent(portal)}`, { cache: "no-store" });
  const data = await upstream.json().catch(() => ({}));
  if (upstream.ok && data && typeof data.theme === "object" && data.theme) {
    for (const key of Object.keys(data.theme)) if (key in PORTAL_THEME_TOKENS) data.theme[key] = PORTAL_THEME_TOKENS[key];
  }
  return Response.json(data, { status: upstream.status, headers: { "cache-control": "no-store" } });
}
