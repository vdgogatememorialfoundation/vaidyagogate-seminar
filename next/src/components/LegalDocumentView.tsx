import Link from "next/link";
import { FileText, ShieldCheck, RotateCcw, Ban, ChevronRight, ArrowLeft } from "lucide-react";

export interface LegalPageItem {
  id: string;
  title: string;
  body: string;
  order?: number;
}

export function normalizeLegalPages(cms: any): LegalPageItem[] {
  const raw = cms?.legalPages;
  if (Array.isArray(raw) && raw.length > 0) {
    return [...raw]
      .filter((p) => p && (p.id || p.title))
      .sort((a, b) => (Number(a.order) || 99) - (Number(b.order) || 99))
      .map((p) => ({
        id: String(p.id || p.title).toLowerCase().replace(/[^a-z0-9-]+/g, "-"),
        title: String(p.title || p.id),
        body: String(p.body || ""),
        order: Number(p.order) || 99,
      }));
  }
  return [];
}

function getIcon(id: string) {
  const k = id.toLowerCase();
  if (k.includes("privacy")) return ShieldCheck;
  if (k.includes("refund")) return RotateCcw;
  if (k.includes("cancel")) return Ban;
  return FileText;
}

export function LegalDocumentView({
  pages,
  activePage,
}: {
  pages: LegalPageItem[];
  activePage: LegalPageItem;
}) {
  const paragraphs = (activePage.body || "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <main className="min-h-screen bg-[#FBF8F1] pb-20">
      <section className="border-b border-slate-200/80 bg-gradient-to-br from-white via-[#FBF8F1] to-[#EFF6FF] py-12 text-ink">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
            <Link href="/" className="hover:text-burgundy">Home</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link href="/legal" className="hover:text-burgundy">Legal &amp; Policies</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-burgundy">{activePage.title}</span>
          </div>
          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-burgundy/20 bg-burgundy/5 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-burgundy">
            <FileText className="h-3.5 w-3.5" /> Official Foundation Policy
          </span>
          <h1 className="mt-3 font-serif text-3xl font-bold text-ink sm:text-4xl">
            {activePage.title}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Vaidya Gogate Memorial Foundation · National Seminar Portal Legal &amp; Compliance Documentation.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-8 px-4 pt-10 sm:px-6 lg:grid-cols-12">
        {/* Sidebar of all Legal Subpages */}
        <aside className="lg:col-span-4">
          <div className="sticky top-28 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-widest text-slate-500">
              Legal Subpages ({pages.length})
            </p>
            <nav className="space-y-1">
              {pages.map((p) => {
                const Icon = getIcon(p.id);
                const isActive = p.id === activePage.id;
                return (
                  <Link
                    key={p.id}
                    href={`/legal/${p.id}`}
                    className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                      isActive
                        ? "bg-burgundy text-white shadow-xs"
                        : "text-slate-700 hover:bg-[#EFF6FF] hover:text-burgundy"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{p.title}</span>
                    </span>
                    <ChevronRight className="h-4 w-4 opacity-70" />
                  </Link>
                );
              })}
            </nav>

            <div className="mt-4 border-t border-slate-100 pt-4 px-2">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-burgundy hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Seminar Portal
              </Link>
            </div>
          </div>
        </aside>

        {/* Main Policy Content */}
        <article className="lg:col-span-8">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
            <div className="border-b border-slate-100 pb-5">
              <h2 className="font-serif text-2xl font-bold text-ink">{activePage.title}</h2>
              <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Vaidya Gogate Memorial Foundation, Pune
              </p>
            </div>

            <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-700">
              {paragraphs.map((para, i) => {
                const isHeading =
                  /^\d+\.\s+/.test(para) ||
                  (para.length < 75 && !para.endsWith(".") && i > 0 && !para.includes(":"));
                if (isHeading) {
                  return (
                    <h3
                      key={i}
                      className="pt-3 font-serif text-lg font-bold text-[#0B1F3A]"
                    >
                      {para}
                    </h3>
                  );
                }
                return (
                  <p key={i} className="whitespace-pre-line">
                    {para}
                  </p>
                );
              })}
            </div>
          </div>

          {/* Quick Links to Other Legal Subpages */}
          {pages.length > 1 && (
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {pages
                .filter((p) => p.id !== activePage.id)
                .map((p) => {
                  const Icon = getIcon(p.id);
                  return (
                    <Link
                      key={p.id}
                      href={`/legal/${p.id}`}
                      className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-burgundy/40 hover:bg-[#EFF6FF]/40"
                    >
                      <span className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF6FF] text-burgundy">
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="font-serif text-sm font-bold text-ink">{p.title}</span>
                      </span>
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </Link>
                  );
                })}
            </div>
          )}
        </article>
      </section>
    </main>
  );
}
