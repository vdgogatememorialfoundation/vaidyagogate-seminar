import { legacyResponse } from "@/lib/legacy-portal";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ rest?: string[] }> }) {
  const { rest = [] } = await params;
  return legacyResponse(request, ["/support-rate", ...rest.map(encodeURIComponent)].join("/"));
}
