import type { Metadata } from "next";

import FinTandemLogo from "@/app/login/FinTandemLogo";
import Registration from "@/components/Forms/Registration/Registration";

export const metadata: Metadata = {
  title: "Регистрация в ФинТандем",
  description:
    "Создайте аккаунт ФинТандем, чтобы автоматизировать финансовый учет бизнеса, ДДС, ОПиУ, платежный календарь и аналитику.",
  alternates: {
    canonical: "/register",
  },
  robots: {
    index: false,
    follow: false,
  },
};

const backgroundGlows = [
  "left-[8%] top-[-120px] h-[320px] w-[320px] bg-[#2447ff]/14",
  "right-[12%] top-[10%] h-[300px] w-[300px] bg-[#1ea7ff]/10",
  "bottom-[-120px] left-1/2 h-[280px] w-[280px] -translate-x-1/2 bg-[#4f46e5]/10",
];

const cardClassName = `
  relative overflow-hidden rounded-[30px]
  border border-white/10
  bg-[linear-gradient(180deg,rgba(9,19,39,0.94)_0%,rgba(8,17,34,0.96)_100%)]
  p-8 md:px-10 md:py-9 lg:px-12
  shadow-[0_30px_80px_rgba(2,8,23,0.55),0_0_0_1px_rgba(255,255,255,0.02)]
  backdrop-blur-2xl
`;

export default function Page() {
  return (
    <main className="relative min-h-screen overflow-hidden text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {backgroundGlows.map((glowClass, index) => (
          <div
            key={index}
            className={`absolute rounded-full blur-3xl ${glowClass}`}
          />
        ))}

        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.03),transparent_35%)]" />
      </div>

      <div className="relative flex min-h-screen items-center justify-center px-4 py-10">
        <section className="w-full max-w-[920px]">
          <div className={cardClassName}>
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#7dc9ff]/60 to-transparent" />
            <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-[#2f7cf7]/10 blur-3xl" />

            <header className="mb-8 text-center">
              <div className="mx-auto mb-5 rounded-[24px] border border-white/10 bg-white/[0.04] px-5 py-5 shadow-[0_10px_30px_rgba(0,0,0,0.18)] backdrop-blur-xl">
                <FinTandemLogo />
              </div>
            </header>

            <div className="mb-7 text-center">
              <div className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full border border-[#21406b] bg-[#0c1d37] px-3 py-1 text-[12px] font-medium text-[#8fd3ff]">
                <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.9)]" />
                14 дней бесплатного доступа
              </div>

              <h1 className="text-[24px] font-semibold tracking-normal text-white">
                Создание аккаунта
              </h1>

              <p className="mt-2 text-sm leading-6 text-slate-400">
                Заполните данные, чтобы получить доступ к платформе и сразу
                начать работу.
              </p>
            </div>

            <Registration />

            <footer className="mt-8 border-t border-white/5 pt-5 text-center text-xs text-slate-500">
              Все права защищены © 2026 ФинТандем ИИ
            </footer>
          </div>
        </section>
      </div>
    </main>
  );
}
