import { cache } from "react";
import { readFile } from "node:fs/promises";
import path from "node:path";

export type LegacyPage = { title: string; html: string };

const ORIGIN = process.env.SEMINAR_API_ORIGIN || "http://127.0.0.1:3000";

async function loadSource(name: string): Promise<string | null> {
  const dir = process.env.LEGACY_HTML_DIR;
  if (dir) {
    try {
      return await readFile(path.join(dir, `${name}.html`), "utf8");
    } catch {
      return null;
    }
  }
  for (const p of [`/${name}`, `/${name}.html`]) {
    try {
      const res = await fetch(`${ORIGIN}${p}`, { cache: "no-store", redirect: "manual" });
      if (res.ok && (res.headers.get("content-type") || "").includes("html")) return await res.text();
    } catch {
      /* try next */
    }
  }
  return null;
}

const HEAD_ASSET = /<link\b[^>]*rel=["']?stylesheet[^>]*>|<style\b[\s\S]*?<\/style>|<script\b[\s\S]*?<\/script>/gi;

/** Rebuilds a legacy portal page (head assets + body) as one markup string the browser parses natively. */
export const loadLegacyPage = cache(async (name: string): Promise<LegacyPage | null> => {
  const src = await loadSource(name);
  if (!src) return null;
  const head = (src.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i) || [])[1] || "";
  const bodyMatch = src.match(/<body\b([^>]*)>([\s\S]*)<\/body>/i);
  const bodyAttrs = bodyMatch ? bodyMatch[1] : "";
  const body = bodyMatch ? bodyMatch[2] : src;
  const title = ((head.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "VGMF Seminar").trim();
  const headAssets = (head.match(HEAD_ASSET) || []).join("\n");

  const attrs: Record<string, string> = {};
  for (const m of bodyAttrs.matchAll(/([\w:-]+)\s*=\s*("([^"]*)"|'([^']*)')/g)) attrs[m[1]] = m[3] ?? m[4] ?? "";
  const applyBody = `<script>(function(b,a){for(var k in a)b.setAttribute(k,a[k]);})(document.body,${JSON.stringify(attrs).replace(/</g, "\\u003c")});</script>`;

  return { title, html: `${applyBody}\n${headAssets}\n${body}` };
});
