"use client";

export interface PortalUser {
  id: number;
  email?: string;
  first_name?: string;
  last_name?: string;
  full_name?: string;
  role?: string;
  user_id_string?: string;
  phone?: string;
  [key: string]: any;
}

const STORAGE_KEYS: Record<string, string[]> = {
  admin: ["admin_user", "seminar_user"],
  staff: ["seminar_staff_user", "admin_user", "seminar_user"],
  judge: ["portal_user_judge", "seminar_judge_user", "seminar_user"],
  scanner: ["portal_user_scanner", "seminar_scanner_user", "seminar_staff_user", "admin_user", "seminar_user"],
};

export function loadPortalUser(portal: "admin" | "staff" | "judge" | "scanner"): PortalUser | null {
  if (typeof window === "undefined") return null;
  const keys = STORAGE_KEYS[portal] || ["seminar_user"];
  for (const k of keys) {
    try {
      const raw = localStorage.getItem(k);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      const u = parsed?.user || parsed;
      if (u && (u.id || u.email)) return u;
    } catch {}
  }
  return null;
}

export function savePortalUser(portal: "admin" | "staff" | "judge" | "scanner", user: PortalUser) {
  if (typeof window === "undefined") return;
  const primaryKey = STORAGE_KEYS[portal]?.[0] || "seminar_user";
  try {
    localStorage.setItem(primaryKey, JSON.stringify(user));
    if (portal === "admin") localStorage.setItem("admin_auth", "1");
  } catch {}
}

export function clearPortalUser(portal: "admin" | "staff" | "judge" | "scanner") {
  if (typeof window === "undefined") return;
  const primaryKey = STORAGE_KEYS[portal]?.[0] || "seminar_user";
  try {
    localStorage.removeItem(primaryKey);
    if (portal === "admin") localStorage.removeItem("admin_auth");
  } catch {}
}

export function portalHeaders(user: PortalUser | null): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (user?.id) h["X-Acting-User-Id"] = String(user.id);
  return h;
}

export function displayName(user: PortalUser | null): string {
  if (!user) return "";
  const full = [user.first_name, user.last_name].filter(Boolean).join(" ").trim();
  return full || user.full_name || user.email || `User #${user.id}`;
}
