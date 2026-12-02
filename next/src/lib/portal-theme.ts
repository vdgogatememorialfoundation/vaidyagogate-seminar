// Prod-matched solid Emerald/Teal & White theme for all staging portals (ZERO gradients, ONE unified button color!)
const PRIMARY = "#0f766e";
const PRIMARY_DARK = "#0d5c4d";
const INK = "#0f172a";
const INK_SOFT = "#334155";
const GOLD = "#b8860b";
const BORDER = "#d1e7e0";
const BORDER_STRONG = "#cbd5e1";
const SURFACE = "#ecfdf5";
const CANVAS = "#f8fafc";
const SOFT = "#d1fae5";

const GROUPS: [string, string[]][] = [
  [PRIMARY, ["#0d9488", "#067d62", "#14b8a6", "#0f9d8a", "#8f2d2d", "#7c3aed", "#6366f1", "#4338ca", "#047857", "#2563eb", "#1d4ed8", "#1b6b52"]],
  [PRIMARY_DARK, ["#115e59", "#134e4a", "#6a1f1f", "#6d28d9", "#5b21b6", "#3730a3", "#064e3b", "#065f46", "#145a47"]],
  [INK, ["#1e3a8a", "#0c4a6e", "#0b3a63", "#172c6b", "#0f4c81", "#1a237e", "#0f294d", "#111827", "#1e293b", "#1e1b4b"]],
  [INK_SOFT, ["#334155", "#374151"]],
  [GOLD, ["#22d3ee", "#c9a227", "#b8953a", "#a78bfa", "#38bdf8", "#7dd3fc", "#0ea5e9"]],
  [BORDER, ["#99f6e4", "#5eead4", "#a5f3fc", "#e4d8c4", "#c7d2fe", "#bae6fd", "#dbeafe"]],
  [BORDER_STRONG, ["#d8c6a4"]],
  [SOFT, ["#ccfbf1", "#f3e6d0"]],
  [SURFACE, ["#faf5ff", "#f3e8ff", "#ede9fe", "#f0fdfa", "#ecfeff", "#f7f3ea", "#eff6ff"]],
  [CANVAS, ["#fbf8f1", "#fdf4ff", "#f4f8ff"]],
];

const HEX = new Map<string, string>();
for (const [to, list] of GROUPS) for (const h of list) HEX.set(h, to);

export function recolor(text: string): string {
  return text.replace(/#[0-9a-fA-F]{6}\b/g, (m) => HEX.get(m.toLowerCase()) || m);
}

export function routeAssets(html: string): string {
  return html.replace(/(href|src)=(["'])\/(css|js)\//g, "$1=$2/portal-assets/$3/");
}

export const PORTAL_THEME_TOKENS: Record<string, string> = {
  primary: PRIMARY,
  primaryMid: PRIMARY,
  primaryDark: PRIMARY_DARK,
  button: PRIMARY,
  accent: GOLD,
  sidebar: "#ffffff",
  sidebarDeep: "#ffffff",
  sidebarText: INK,
  sidebarTextMuted: "#475569",
  sidebarHeading: PRIMARY,
  background: CANVAS,
  text: INK,
  fontFamily: "'Outfit', system-ui, sans-serif",
  fontDisplay: "'Fraunces', Georgia, serif",
};
