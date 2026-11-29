import { Suspense } from "react";
import DoctorDashboardShell from "@/components/doctor/DoctorDashboardShell";

export const dynamic = "force-dynamic";

export default function DoctorPortalPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm font-semibold text-slate-500">
          Loading Doctor Dashboard...
        </div>
      }
    >
      <DoctorDashboardShell />
    </Suspense>
  );
}
