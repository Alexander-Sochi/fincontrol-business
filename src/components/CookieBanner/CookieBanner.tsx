"use client";

import Link from "next/link";
import { Cookie, ShieldCheck } from "lucide-react";
import { useState, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { useSideBar } from "@/providers/SideBarContext/SideBarContext";
import { useStore } from "@/store/store";

const COOKIE_BANNER_STORAGE_KEY = "fincontrol-cookie-banner-acknowledged-v1";
const subscribe = () => () => undefined;
const getServerSnapshot = () => false;
const getClientSnapshot = () => {
  if (typeof window === "undefined") {
    return false;
  }

  return !window.localStorage.getItem(COOKIE_BANNER_STORAGE_KEY);
};

export default function CookieBanner() {
  const { isCollapsed } = useSideBar();
  const profileData = useStore((state) => state.profileData);
  const [isDismissed, setIsDismissed] = useState(false);
  const isVisible = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  const handleAccept = () => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(COOKIE_BANNER_STORAGE_KEY, "accepted");
    }

    setIsDismissed(true);
  };

  if (!isVisible || isDismissed) {
    return null;
  }

  const shellOffsetClass = profileData
    ? isCollapsed
      ? "left-0 right-0 min-[1200px]:left-[calc(var(--sidebar-width-collapsed)+1rem)] min-[1200px]:right-4 xl:right-5"
      : "left-0 right-0 min-[1200px]:left-[calc(var(--sidebar-width)+1rem)] min-[1200px]:right-4 xl:right-5"
    : "left-0 right-0";

  return (
    <div
      className={`pointer-events-none fixed bottom-4 z-[60] px-3 sm:px-4 ${shellOffsetClass}`}
      aria-live="polite"
    >
      <section className="pointer-events-auto mx-auto max-w-[980px] animate-[toast-fade-in_0.26s_ease-out]">
        <div className="relative overflow-hidden rounded-[28px] border border-white/20 bg-[linear-gradient(135deg,rgba(7,16,33,0.94)_0%,rgba(14,32,65,0.94)_52%,rgba(24,77,165,0.88)_100%)] p-4 text-white shadow-[0_28px_80px_-34px_rgba(15,23,42,0.7)] backdrop-blur-2xl sm:p-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
          >
            <div className="absolute -left-10 top-1/2 h-28 w-28 -translate-y-1/2 rounded-full bg-cyan-300/20 blur-3xl" />
            <div className="absolute -right-6 top-0 h-24 w-24 rounded-full bg-blue-300/15 blur-3xl" />
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent" />
          </div>

          <div className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 shadow-inner shadow-white/10">
                <Cookie className="h-5 w-5 text-cyan-100" />
              </div>

              <div className="min-w-0">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full border border-cyan-300/25 bg-cyan-300/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-cyan-100">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Технические cookie
                  </span>

                  <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-200/90">
                    Без рекламных трекеров
                  </span>
                </div>

                <p className="max-w-3xl text-sm font-medium leading-6 text-slate-50 sm:text-[15px]">
                  Мы используем cookie и локальное хранилище, чтобы
                  поддерживать вход в систему, сохранять настройки интерфейса и
                  обеспечивать стабильную работу платформы.
                </p>

                <p className="mt-2 max-w-3xl text-xs leading-5 text-slate-200/80 sm:text-[13px]">
                  Нажимая{" "}
                  <span className="font-semibold text-white/95">&laquo;Ок&raquo;</span>,
                  вы подтверждаете, что ознакомились с{" "}
                  <Link
                    href="/privacy-policy"
                    className="font-semibold text-cyan-100 underline decoration-cyan-200/40 underline-offset-4 transition hover:text-white"
                  >
                    политикой конфиденциальности
                  </Link>
                  .
                </p>
              </div>
            </div>

            <div className="flex justify-end lg:pb-1">
              <Button
                type="button"
                onClick={handleAccept}
                className="h-11 min-w-28 rounded-2xl border border-white/15 bg-white text-sm font-semibold text-slate-950 shadow-[0_16px_40px_-20px_rgba(255,255,255,0.75)] transition hover:bg-slate-100"
              >
                Ок
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
