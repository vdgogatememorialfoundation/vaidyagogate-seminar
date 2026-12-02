import type { Metadata } from "next";
import "../(site)/globals.css";

export const metadata: Metadata = {
  title: "VGMF National Seminar · Portal",
  description: "Vaidya Gogate Memorial Foundation National Seminar Portal",
};

export default function PortalsUiLayout({ children }: { children: React.ReactNode }) {
  return children;
}
