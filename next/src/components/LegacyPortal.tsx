import { notFound } from "next/navigation";
import { loadLegacyPage } from "@/lib/legacy-portal";

export default async function LegacyPortal({ name }: { name: string }) {
  const page = await loadLegacyPage(name);
  if (!page) notFound();
  return <div id="vgmf-legacy-root" style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: page.html }} />;
}

export async function legacyTitle(name: string) {
  const page = await loadLegacyPage(name);
  return page?.title || "VGMF Seminar";
}
