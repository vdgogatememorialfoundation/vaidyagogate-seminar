import { recolor, routeAssets } from "@/lib/portal-theme";

const ORIGIN = process.env.SEMINAR_API_ORIGIN || "http://127.0.0.1:3000";

const THEME =
  '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Outfit:wght@400;500;600;700;800&display=swap">' +
  '<link rel="stylesheet" href="/portal-theme.css?v=10">';

/**
 * Serves a legacy portal page (admin, doctor, judge, …) from Next.js: the existing server renders it,
 * and the page and its assets are re-themed to the vaidyagogate.org palette.
 */
export async function legacyResponse(request: Request, pagePath: string): Promise<Response> {
  const url = new URL(request.url);
  const headers: Record<string, string> = { accept: "text/html" };
  for (const h of ["cookie", "user-agent", "accept-language"]) {
    const v = request.headers.get(h);
    if (v) headers[h] = v;
  }
  let upstream: Response;
  try {
    upstream = await fetch(`${ORIGIN}${pagePath}${url.search}`, { cache: "no-store", redirect: "manual", headers });
  } catch {
    return new Response("Portal temporarily unavailable", { status: 502 });
  }
  const out = new Headers({ "cache-control": "no-store" });
  for (const c of upstream.headers.getSetCookie()) out.append("set-cookie", c);
  const location = upstream.headers.get("location");
  if (upstream.status >= 300 && upstream.status < 400 && location) {
    out.set("location", location);
    return new Response(null, { status: upstream.status, headers: out });
  }
  const type = upstream.headers.get("content-type") || "";
  if (!type.includes("html")) {
    out.set("content-type", type || "application/octet-stream");
    return new Response(upstream.body, { status: upstream.status, headers: out });
  }
  let html = recolor(routeAssets(await upstream.text()));
  html = html.replace(/fa-file-invoice-dollar|fa-dollar-sign/gi, "fa-rupee-sign");
  html = /<\/head>/i.test(html) ? html.replace(/<\/head>/i, `${THEME}<script defer src="/portal-eligibility.js?v=4"></script></head>`) : THEME + html;
  out.set("content-type", "text/html; charset=utf-8");
  return new Response(html, { status: upstream.status, headers: out });
}
