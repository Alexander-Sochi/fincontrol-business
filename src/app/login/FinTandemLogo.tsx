import Image from "next/image";

type FinTandemLogoProps = {
  className?: string;
  markClassName?: string;
  showTagline?: boolean;
};

export default function FinTandemLogo({
  className = "",
  markClassName = "",
  showTagline = true,
}: FinTandemLogoProps) {
  return (
    <div className={`select-none text-center ${className}`}>
      <div
        className={`mx-auto mb-4 w-[240px] md:w-[290px] ${markClassName}`}
      >
        <Image
          src="/fintandem-logo.svg"
          alt="ФинТандем"
          width={420}
          height={240}
          className="h-auto w-full drop-shadow-[0_14px_30px_rgba(37,99,235,0.18)]"
        />
      </div>

      {showTagline && (
        <p className="mt-3 text-[11px] font-medium uppercase tracking-[0.24em] text-slate-400 md:text-[12px]">
          Финансовый интеллект будущего
        </p>
      )}
    </div>
  );
}
