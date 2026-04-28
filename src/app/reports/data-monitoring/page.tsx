import InstructionsButton from "@/components/Buttons/Instructions/Instructions";
import { requireTariffAccess } from "@/lib/tariffAccessServer";

import DataMonitoringClient from "./DataMonitoringClient";

export default async function DataMonitoringPage() {
  await requireTariffAccess("/reports/data-monitoring");

  return (
    <div className="space-y-6 pb-12 pt-6">
      <div className="flex justify-end">
        <InstructionsButton href="/knowledge-base/reports" />
      </div>

      <DataMonitoringClient />
    </div>
  );
}
