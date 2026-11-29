import LegacyPortal, { legacyTitle } from "@/components/LegacyPortal";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: await legacyTitle("admin-live-scanner") };
}

export default function Page() {
  return <LegacyPortal name="admin-live-scanner" />;
}
