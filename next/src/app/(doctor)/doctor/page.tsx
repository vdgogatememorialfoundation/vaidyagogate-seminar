import { Suspense } from "react";
import DoctorDashboardShell from "@/components/doctor/DoctorDashboardShell";

export const dynamic = "force-dynamic";

export default function DoctorPage() {
  return (
    <Suspense fallback={null}>
      <DoctorDashboardShell />
    </Suspense>
  );
}
