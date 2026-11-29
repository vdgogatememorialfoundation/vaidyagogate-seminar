import type { Viewport } from "next";

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#8F2D2D" };

export default function PortalRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
