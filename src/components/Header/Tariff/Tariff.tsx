type TariffProps = {
  date: Date;
  licenseTypeName?: string | null;
};

export default function Tariff({ licenseTypeName }: TariffProps) {
  return (
    <div className="mt-4 px-4 text-[13px] font-bold uppercase tracking-widest text-slate-500">
      Тариф: {licenseTypeName ?? "Базовый"}
    </div>
  );
}
