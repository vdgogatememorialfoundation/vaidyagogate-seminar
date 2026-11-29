import type { Metadata, Viewport } from "next";
import LiveChatWidget from "@/components/LiveChatWidget";
import "../(site)/globals.css";

export const metadata: Metadata = {
  title: "Doctor Portal — VGMF National Seminar",
  description: "Seminar registrations, payments, e-tickets, certificates, case presentations and support for doctors.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#8F2D2D",
};

export default function DoctorLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Outfit:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#FBF8F1] text-ink antialiased">
        {children}
        <LiveChatWidget portal="doctor" />
      </body>
    </html>
  );
}
