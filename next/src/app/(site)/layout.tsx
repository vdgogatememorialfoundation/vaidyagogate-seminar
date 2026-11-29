import type { Metadata, Viewport } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import LiveChatWidget from "@/components/LiveChatWidget";
import "./globals.css";

export const metadata: Metadata = {
  title: "VGMF National Seminar — Vaidya Gogate Memorial Foundation",
  description:
    "Official National Ayurvedic Seminar, Case Presentation, Clinical Video Library, QR E-Tickets, and Verified E-Certificates by Vaidya Gogate Memorial Foundation.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#8F2D2D",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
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
      <body className="min-h-screen bg-white text-ink antialiased">
        <Navbar />
        {children}
        <Footer />
        <LiveChatWidget />
      </body>
    </html>
  );
}
