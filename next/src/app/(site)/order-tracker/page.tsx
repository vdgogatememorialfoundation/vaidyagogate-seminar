import OrderTrackClient from "@/components/OrderTrackClient";

export const dynamic = "force-dynamic";

export default function OrderTrackerPage() {
  return (
    <OrderTrackClient
      title="Order & Shipment Tracker"
      subtitle="Track your VGMF book desk orders and courier shipments with live step-by-step updates."
    />
  );
}
