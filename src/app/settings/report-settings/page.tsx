import { requireTariffAccess } from "@/lib/tariffAccessServer";
import ReportSettingsScreen from "./ReportSettingsScreen";

export const dynamic = "force-dynamic";

export default async function ReportSettingsPage() {
  await requireTariffAccess("/settings/report-settings");

  return <ReportSettingsScreen />;
}
