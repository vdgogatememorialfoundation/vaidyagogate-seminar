import type { NextConfig } from "next";

const API = process.env.SEMINAR_API_ORIGIN || "http://127.0.0.1:3000";

const nextConfig: NextConfig = {
  compress: true,
  turbopack: { root: __dirname },
  poweredByHeader: false,
  images: { unoptimized: true },
  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/doctor.html", destination: "/doctor", permanent: true },
      { source: "/admin.html", destination: "/admin", permanent: true },
      { source: "/judge.html", destination: "/judge", permanent: true },
      { source: "/scanner.html", destination: "/scanner", permanent: true },
      { source: "/staff.html", destination: "/staff", permanent: true },
      { source: "/support.html", destination: "/support", permanent: true },
      { source: "/hall.html", destination: "/hall", permanent: true },
      { source: "/live.html", destination: "/live", permanent: true },
      { source: "/services.html", destination: "/services", permanent: true },
      { source: "/legal.html", destination: "/legal", permanent: true },
      { source: "/verify-certificate.html", destination: "/verify", permanent: true },
      { source: "/certificate-scanner.html", destination: "/certificate-scanner", permanent: true },
      { source: "/track-book.html", destination: "/track-book", permanent: true },
      { source: "/track-shipment.html", destination: "/track-shipment", permanent: true },
      { source: "/order-tracker.html", destination: "/order-tracker", permanent: true },
      { source: "/live-chat.html", destination: "/live-chat", permanent: true },
      { source: "/onspot.html", destination: "/onspot", permanent: true },
      { source: "/pos.html", destination: "/pos", permanent: true },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [],
      afterFiles: [],
      // Next.js routes win; everything else (APIs, assets, pages not built in Next.js) goes to the existing server.
      fallback: [
        { source: "/api/:path*", destination: `${API}/api/:path*` },
        { source: "/uploads/:path*", destination: `${API}/uploads/:path*` },
        { source: "/certificate/:path*", destination: `${API}/certificate/:path*` },
        { source: "/js/:path*", destination: `${API}/js/:path*` },
        { source: "/css/:path*", destination: `${API}/css/:path*` },
        { source: "/:path*", destination: `${API}/:path*` },
      ],
    };
  },
};

export default nextConfig;
