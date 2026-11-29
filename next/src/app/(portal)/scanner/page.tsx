import LegacyPortal, { legacyTitle } from "@/components/LegacyPortal";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: await legacyTitle("scanner") };
}

export default function Page() {
  return <LegacyPortal name="scanner" />;
}
