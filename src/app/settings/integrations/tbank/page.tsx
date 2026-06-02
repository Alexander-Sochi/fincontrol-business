import InstructionsButton from "@/components/Buttons/Instructions/Instructions";
import {
  ReportHero,
  ReportPill,
} from "@/components/Reports/FintechReportChrome";
import { ExternalLink, ShieldCheck } from "lucide-react";

import ApiBankIntegration from "../../bank-integration/ApiBankIntegration";

export default function TBankIntegrationPage() {
  return (
    <div className="space-y-6 pb-12 pt-6">
      <div className="flex justify-end">
        <InstructionsButton />
      </div>

      <ReportHero
        eyebrow="Интеграции с банками"
        title="Т-Банк"
        description="Подключение Т-Банка через OAuth / T-Business ID."
        pills={
          <>
            <ReportPill
              icon={<ExternalLink className="h-4 w-4" />}
              label="OAuth redirect"
            />
            <ReportPill
              icon={<ShieldCheck className="h-4 w-4" />}
              label="Токены хранятся на backend"
              accent="blue"
            />
          </>
        }
      />

      <ApiBankIntegration />
    </div>
  );
}
