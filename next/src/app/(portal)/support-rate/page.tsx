import LegacyPortal, { legacyTitle } from "@/components/LegacyPortal";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: await legacyTitle("support-rate") };
}

export default function Page() {
  return <LegacyPortal name="support-rate" />;
}
