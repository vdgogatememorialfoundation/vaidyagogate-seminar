import { notFound } from "next/navigation";
import { fetchSiteCms } from "@/lib/seminar-api";
import { LegalDocumentView, normalizeLegalPages } from "@/components/LegalDocumentView";

export const dynamic = "force-dynamic";

export default async function LegalSubpage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [cms, { slug }] = await Promise.all([fetchSiteCms(), params]);
  const pages = normalizeLegalPages(cms);
  const key = decodeURIComponent(slug || "").toLowerCase();
  const active = pages.find((p) => p.id.toLowerCase() === key);

  if (!active) {
    notFound();
  }

  return <LegalDocumentView pages={pages} activePage={active} />;
}
