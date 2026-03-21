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
              name: "Тариф",
              value: profileData.LicenseTypeName,
            },
            {
              name: "Дата начала",
              value: new Date(profileData.LicenseDateStart).toLocaleDateString(
                "ru-RU",
              ),
            },
            {
              name: "Дата окончания",
              value: new Date(profileData.LicenseDateStop).toLocaleDateString(
                "ru-RU",
              ),
            },
            {
              name: "Следующий платеж",
              value: formatCurrency(profileData.LicensePrice),
            },
          ]
        : [],
    [profileData],
  );

  return <InfoCards data={tariffTableData} />;
}
