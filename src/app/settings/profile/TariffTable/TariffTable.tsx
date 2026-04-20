"use client";

import { useMemo } from "react";

import InfoCards from "@/components/InfoCards/InfoCards";
import { formatCurrency } from "@/lib/utils";
import { useStore } from "@/store/store";

export default function TariffTable() {
  const profileData = useStore((store) => store.profileData);

  const tariffTableData = useMemo(
    () =>
      profileData
        ? [
            {
              name: "Текущий тариф",
              value: profileData.LicenseTypeName,
            },
            {
              name: "Старт лицензии",
              value: new Date(profileData.LicenseDateStart).toLocaleDateString(
                "ru-RU",
              ),
            },
            {
              name: "Действует до",
              value: new Date(profileData.LicenseDateStop).toLocaleDateString(
                "ru-RU",
              ),
            },
            {
              name: "Следующий платёж",
              value: formatCurrency(
                profileData.LicenseNextPaymentAmount ?? profileData.LicensePrice,
              ),
            },
          ]
        : [],
    [profileData],
  );

  return <InfoCards data={tariffTableData} />;
}
