import React from "react";

type TariffProps = {
  date: Date;
  licenseTypeName?: string | null;
};

export default function Tariff({ date, licenseTypeName }: TariffProps) {
  const now = new Date();
  const diff = date.getTime() - now.getTime();
  const daysLeft = Math.ceil(diff / (1000 * 60 * 60 * 24));

  const isExpired = daysLeft < 0;
  const isSoon = daysLeft >= 0 && daysLeft <= 7;

  const getStatusText = () => {
    if (isExpired) return "НЕ АКТИВЕН";
    if (isSoon) return `ИСТЕКАЕТ ЧЕРЕЗ ${daysLeft} ДН.`;
    return "АКТИВЕН";
  };

  return (

      <div className="mt-4 px-4 text-[13px] font-bold text-slate-500 uppercase tracking-widest">
        Тариф: {licenseTypeName ?? "Базовый"}
      </div>

  );
}