type FinTandemLogoProps = {
  className?: string;
  showTagline?: boolean;
};

export default function FinTandemLogo({
  className = "",
  showTagline = true,
}: FinTandemLogoProps) {
  return (
    <div className={`text-center select-none ${className}`}>
      <div
        role="img"
        aria-label="ФИН ТандемИИ"
        className="mx-auto mb-4 w-[240px] md:w-[290px]"
      >
        <svg
          viewBox="0 0 420 240"
          className="h-auto w-full drop-shadow-[0_14px_30px_rgba(37,99,235,0.18)]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="barGreen1" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34d399" />
              <stop offset="100%" stopColor="#15803d" />
            </linearGradient>

            <linearGradient id="barGreen2" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4ade80" />
              <stop offset="100%" stopColor="#166534" />
            </linearGradient>

            <linearGradient id="barBlue1" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#1d4ed8" />
            </linearGradient>

            <linearGradient id="barBlue2" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#60a5fa" />
              <stop offset="100%" stopColor="#1e3a8a" />
            </linearGradient>

            <linearGradient id="arrowMain" x1="64" y1="170" x2="360" y2="70">
              <stop offset="0%" stopColor="#dbeafe" />
              <stop offset="45%" stopColor="#f8fafc" />
              <stop offset="100%" stopColor="#93c5fd" />
            </linearGradient>

            <linearGradient id="arrowShadow" x1="72" y1="185" x2="340" y2="95">
              <stop offset="0%" stopColor="#1e3a8a" />
              <stop offset="100%" stopColor="#2563eb" />
            </linearGradient>

            <linearGradient id="baseArc" x1="70" y1="190" x2="300" y2="170">
              <stop offset="0%" stopColor="#0f2f6b" />
              <stop offset="100%" stopColor="#1d4ed8" />
            </linearGradient>

            <filter
              id="softGlow"
              x="-50%"
              y="-50%"
              width="200%"
              height="200%"
            >
              <feGaussianBlur stdDeviation="10" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* glow behind */}
          <ellipse
            cx="208"
            cy="118"
            rx="120"
            ry="84"
            fill="#2563eb"
            opacity="0.08"
            filter="url(#softGlow)"
          />

          {/* bars */}
          <rect x="118" y="108" width="48" height="84" rx="14" fill="url(#barGreen1)" />
          <rect x="176" y="74" width="48" height="118" rx="14" fill="url(#barGreen2)" />
          <rect x="234" y="36" width="48" height="156" rx="14" fill="url(#barBlue1)" />
          <rect x="292" y="90" width="48" height="102" rx="14" fill="url(#barBlue2)" />

          {/* bottom arc */}
          <path
            d="M92 176C122 196 166 206 218 206C274 206 318 194 350 166"
            stroke="url(#baseArc)"
            strokeWidth="18"
            strokeLinecap="round"
            opacity="0.95"
          />

          {/* arrow shadow */}
          <path
            d="M90 170C126 138 188 135 236 142C274 147 309 136 344 108"
            stroke="url(#arrowShadow)"
            strokeWidth="22"
            strokeLinecap="round"
            opacity="0.95"
          />

          {/* main arrow */}
          <path
            d="M82 160C118 128 182 124 232 130C278 136 314 124 360 84"
            stroke="url(#arrowMain)"
            strokeWidth="18"
            strokeLinecap="round"
          />

          {/* arrow head */}
          <path
            d="M348 86L380 76L368 108"
            fill="url(#arrowMain)"
          />

          {/* front highlight */}
          <path
            d="M92 154C127 126 184 124 229 130"
            stroke="white"
            strokeOpacity="0.35"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* <div className="flex items-end justify-center leading-none tracking-[-0.06em]">
        <span className="bg-[linear-gradient(180deg,#4ade80_0%,#15803d_100%)] bg-clip-text text-[42px] font-black text-transparent md:text-[52px]">
          Фин
        </span>
        <span className="bg-[linear-gradient(180deg,#60a5fa_0%,#1d4ed8_100%)] bg-clip-text text-[42px] font-black text-transparent md:text-[52px]">
          Тандем
        </span>
        <span className="bg-[linear-gradient(180deg,#dbeafe_0%,#94a3b8_100%)] bg-clip-text text-[42px] font-black text-transparent md:text-[52px]">
          ИИ
        </span>
      </div> */}

      {showTagline && (
        <p className="mt-3 text-[11px] font-medium uppercase tracking-[0.24em] text-slate-400 md:text-[12px]">
          Финансовый интеллект будущего
        </p>
      )}
    </div>
  );
}