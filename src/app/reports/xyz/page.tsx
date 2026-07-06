import { Suspense } from "react";

import { requireTariffAccess } from "@/lib/tariffAccessServer";

import XyzReport from "./XyzReport";

export default async function XyzPage() {
  await requireTariffAccess("/reports/xyz");

  return (
    <div className="space-y-6 pb-12 pt-6">
      <Suspense fallback={null}>
        <XyzReport />
      </Suspense>
    </div>
  );
}
