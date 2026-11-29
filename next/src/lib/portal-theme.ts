// Maps the legacy portal palette (teal / blue / indigo / purple / slate) onto the vaidyagogate.org palette.
const BURGUNDY = "#8f2d2d";
const BURGUNDY_DARK = "#6a1f1f";
const INK = "#0b1f3a";
const INK_SOFT = "#16325c";
const GOLD = "#b8953a";
const BORDER = "#e4d8c4";
const BORDER_STRONG = "#d8c6a4";
const PAPER = "#f7f3ea";
const CREAM = "#fbf8f1";
const SOFT = "#f3e6d0";

const GROUPS: [string, string[]][] = [
  [BURGUNDY, ["#0d9488", "#0f766e", "#067d62", "#14b8a6", "#0f9d8a", "#1d4ed8", "#2563eb", "#0284c7", "#0369a1", "#0ea5e9", "#3b82f6", "#2874f0", "#7c3aed", "#6366f1", "#4338ca", "#047857"]],
  [BURGUNDY_DARK, ["#115e59", "#134e4a", "#1e40af", "#6d28d9", "#5b21b6", "#3730a3", "#064e3b", "#065f46"]],
  [INK, ["#1e3a8a", "#0c4a6e", "#0b3a63", "#172c6b", "#0f4c81", "#1a237e", "#0f172a", "#111827", "#1e293b", "#1e1b4b", "#1e3a5f"]],
  [INK_SOFT, ["#334155", "#374151"]],
  [GOLD, ["#22d3ee", "#c9a227", "#a78bfa", "#38bdf8", "#7dd3fc"]],
  [BORDER, ["#99f6e4", "#5eead4", "#a5f3fc", "#93c5fd", "#bfdbfe", "#c7d2fe", "#bae6fd", "#e2e8f0", "#e6ecf2"]],
  [BORDER_STRONG, ["#cbd5e1"]],
  [SOFT, ["#ccfbf1", "#dbeafe", "#e0f2fe"]],
  [PAPER, ["#faf5ff", "#f3e8ff", "#ede9fe", "#e8f4fc", "#f0fdfa", "#ecfeff", "#eff6ff", "#f0f9ff", "#eef2ff", "#f5f3ff", "#f1f5f9", "#f6f9fc"]],
  [CREAM, ["#f8fafc", "#f8fbff", "#fdf4ff"]],
  ["#5c5648", ["#64748b", "#78716c"]],
  ["#4a4438", ["#475569"]],
  ["#8a8272", ["#94a3b8"]],
];

const HEX = new Map<string, string>();
for (const [to, list] of GROUPS) for (const h of list) HEX.set(h, to);

const RGB: [RegExp, string][] = [
  [/rgba?\(\s*(13,\s*148,\s*136|15,\s*118,\s*110|20,\s*184,\s*166|37,\s*99,\s*235|29,\s*78,\s*216|124,\s*58,\s*237|99,\s*102,\s*241|16,\s*185,\s*129)\s*([,)])/gi, "rgba(216, 198, 164$2"],
  [/rgba?\(\s*(5,\s*150,\s*105|4,\s*120,\s*87)\s*([,)])/gi, "rgba(143, 45, 45$2"],
  [/rgba?\(\s*(6,\s*78,\s*59|2,\s*44,\s*34)\s*([,)])/gi, "rgba(11, 31, 58$2"],
  [/rgba?\(\s*224,\s*242,\s*254\s*([,)])/gi, "rgba(247, 243, 234$1"],
  [/rgba?\(\s*240,\s*253,\s*250\s*([,)])/gi, "rgba(251, 248, 241$1"],
  [/rgba?\(\s*(30,\s*58,\s*138|15,\s*23,\s*42)\s*([,)])/gi, "rgba(11, 31, 58$2"],
  [/rgba?\(\s*241,\s*245,\s*249\s*([,)])/gi, "rgba(247, 243, 234$1"],
  [/rgba?\(\s*248,\s*250,\s*252\s*([,)])/gi, "rgba(251, 248, 241$1"],
  [/rgba?\(\s*226,\s*232,\s*240\s*([,)])/gi, "rgba(228, 216, 196$1"],
];

export function recolor(text: string): string {
  let out = text.replace(/#[0-9a-fA-F]{6}\b/g, (m) => HEX.get(m.toLowerCase()) || m);
  for (const [re, to] of RGB) out = out.replace(re, to);
  return out;
}

/** Load legacy CSS/JS through the theming route so their colours are remapped too. */
export function routeAssets(html: string): string {
  return html.replace(/(href|src)=(["'])\/(css|js)\//g, "$1=$2/portal-assets/$3/");
}

/** vaidyagogate.org values for the Admin-configurable portal theme tokens (public/js/portal-theme.js). */
export const PORTAL_THEME_TOKENS: Record<string, string> = {
  primary: BURGUNDY,
  primaryMid: BURGUNDY,
  primaryDark: BURGUNDY_DARK,
  button: BURGUNDY,
  accent: GOLD,
  sidebar: "#ffffff",
  sidebarDeep: "#ffffff",
  sidebarText: INK,
  sidebarTextMuted: "#5c5648",
  sidebarHeading: BURGUNDY,
  background: CREAM,
  text: INK,
  fontFamily: "'Outfit', system-ui, sans-serif",
  fontDisplay: "'Fraunces', Georgia, serif",
};
