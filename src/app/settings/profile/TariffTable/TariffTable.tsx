"use client";

import { useEffect, useState } from "react";

import { useStore } from "@/store/store";
import { formatCurrency } from "@/lib/utils";
import InfoCards from "@/components/InfoCards/InfoCards";
export default function TariffTable() {
  const [TarifTableData, setTarifTableData] = useState<
    { name: string; value: string }[]
  >([]);
  const profileData = useStore((store) => store.profileData);

  useEffect(() => {
    if (profileData) {
      setTarifTableData([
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
      ]);
    }
  }, [profileData]);

 return <InfoCards data={TarifTableData} />;
}
