import { NextResponse, type NextRequest } from "next/server";

const API = process.env.SEMINAR_API_ORIGIN || "http://127.0.0.1:3000";
const PREVIEW_COOKIE = "vgmf_maint_preview";
const OPEN_HOSTS = new Set(["staging.seminar.vaidyagogate.org", "localhost", "127.0.0.1"]);
const OPEN_PATHS = ["/admin", "/maintenance"];
const TTL_MS = 15_000;

let status: { at: number; disabled: boolean } = { at: 0, disabled: false };
const previewOk = new Map<string, number>();

async function maintenanceOn() {
  if (Date.now() - status.at < TTL_MS) return status.disabled;
  try {
    const res = await fetch(`${API}/api/public/maintenance-status`, { cache: "no-store" });
    const data = res.ok ? await res.json() : {};
    status = { at: Date.now(), disabled: !!data.disabled };
  } catch {
    status = { at: Date.now(), disabled: false };
  }
  return status.disabled;
}

/** The Express server owns the preview secret: a token is valid if Express lets it past maintenance. */
async function validPreview(token: string) {
  const seen = previewOk.get(token);
  if (seen && Date.now() - seen < 60_000) return true;
  try {
    const res = await fetch(`${API}/maintenance-check?preview=${encodeURIComponent(token)}`, {
      cache: "no-store",
      redirect: "manual",
      headers: { host: "seminar.vaidyagogate.org" },
    });
    if (res.status !== 503) {
      previewOk.set(token, Date.now());
      return true;
    }
  } catch {
    /* treat as invalid */
  }
  return false;
}

export async function proxy(request: NextRequest) {
  const host = (request.headers.get("x-forwarded-host") || request.headers.get("host") || "").split(":")[0].toLowerCase();
  const { pathname, searchParams } = request.nextUrl;
  if (OPEN_HOSTS.has(host) || OPEN_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return NextResponse.next();
  if (!(await maintenanceOn())) return NextResponse.next();

  const queryToken = searchParams.get("preview") || searchParams.get("vgmf_preview") || "";
  const token = queryToken || request.cookies.get(PREVIEW_COOKIE)?.value || "";
  if (token && (await validPreview(token))) {
    const res = NextResponse.next();
    if (queryToken) res.cookies.set(PREVIEW_COOKIE, queryToken, { httpOnly: true, sameSite: "lax", secure: true, path: "/" });
    return res;
  }
  const url = request.nextUrl.clone();
  url.pathname = "/maintenance";
  url.search = "";
  return NextResponse.rewrite(url, { status: 503 });
}

export const config = {
  matcher: ["/((?!api|_next|uploads|js|css|certificate|favicon|portal-assets|portal-theme.css).*)"],
};
