import { recolor } from "@/lib/portal-theme";

const API = process.env.SEMINAR_API_ORIGIN || "http://127.0.0.1:3000";

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  if (!path.length || !["css", "js"].includes(path[0]) || path.some((p) => p === ".." || p.includes("\\"))) {
    return new Response("Not found", { status: 404 });
  }
  const search = new URL(request.url).search;
  const upstream = await fetch(`${API}/${path.map(encodeURIComponent).join("/")}${search}`, { cache: "no-store" });
  if (!upstream.ok) return new Response(upstream.body, { status: upstream.status });
  const type = upstream.headers.get("content-type") || (path[0] === "css" ? "text/css" : "application/javascript");
  return new Response(recolor(await upstream.text()), {
    headers: { "content-type": type, "cache-control": "public, max-age=300" },
  });
}
