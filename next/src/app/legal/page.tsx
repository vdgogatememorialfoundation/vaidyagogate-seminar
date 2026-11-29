import { fetchSiteCms } from "@/lib/seminar-api";
import { LegalDocumentView, normalizeLegalPages } from "@/components/LegalDocumentView";

export const dynamic = "force-dynamic";

export default async function LegalPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const [cms, sp] = await Promise.all([fetchSiteCms(), searchParams]);
  const pages = normalizeLegalPages(cms);
  const requested = (sp?.page || "").toLowerCase();
  const active =
    pages.find((p) => p.id.toLowerCase() === requested) ||
    pages[0] || {
      id: "terms",
      title: "Terms & Conditions",
      body: "Policy details are currently being updated.",
    };

  return <LegalDocumentView pages={pages.length ? pages : [active]} activePage={active} />;
}
