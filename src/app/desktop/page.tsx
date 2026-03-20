import InstructionsButton from "@/components/Buttons/Instructions/Instructions";
import DesktopDashboardView from "@/components/Desktop/DesktopDashboardView";
import { desktopDashboardMock } from "@/lib/desktopDashboard";

export default function DesktopPage() {
  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <InstructionsButton href="/knowledge-base" />
      </div>

      <DesktopDashboardView data={desktopDashboardMock} />
    </div>
  );
}
