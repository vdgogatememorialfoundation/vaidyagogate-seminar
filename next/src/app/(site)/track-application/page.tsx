import ApplicationLookupClient from "@/components/ApplicationLookupClient";
import ApplicationTrackClient from "@/components/ApplicationTrackClient";

export const metadata = { title: "Track Application — VGMF National Seminar" };

export default async function TrackApplicationPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; applicationId?: string }>;
}) {
  const { q, applicationId } = await searchParams;
  return (
    <>
      <ApplicationLookupClient initialQuery={q || applicationId || ""} />
      <ApplicationTrackClient />
    </>
  );
}
