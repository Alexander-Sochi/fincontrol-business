"use client";

import Cookies from "js-cookie";
import { Bell, ChevronDown, LogOut, Menu, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { PAGES_HEADER } from "../../data/pages";
import { Button } from "../ui/button";

import { fetchCurrentAccountsBalance } from "@/lib/balances";
import { COOKIE_NAMES } from "@/lib/cookieNames";
import { useSideBar } from "@/providers/SideBarContext/SideBarContext";
import { useStore } from "@/store/store";

export default function Header() {
  const [, setIsLoading] = useState(true);

  const { fetchProfileData, removeProfileData } = useStore();
  const profileData = useStore((state) => state.profileData);
  const { isOpen, toggleSideBar } = useSideBar();

  const pathName = usePathname();
  const router = useRouter();

  const [currentBalance, setCurrentBalance] = useState<number | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const isAuthPage = pathName === "/login" || pathName === "/register";

  useEffect(() => {
    if (isAuthPage) {
      removeProfileData();
    }
  }, [isAuthPage, removeProfileData]);

  useEffect(() => {
    if (isAuthPage) {
      return;
    }

    const fetchData = async () => {
      setIsLoading(true);
      await fetchProfileData().finally(() => setIsLoading(false));
    };

    void fetchData();
  }, [fetchProfileData, isAuthPage]);

  useEffect(() => {
    if (isAuthPage || !profileData) {
      return;
    }

    let isMounted = true;

    const loadBalance = async () => {
      try {
        const balance = await fetchCurrentAccountsBalance();

        if (isMounted) {
          setCurrentBalance(balance);
        }
      } catch {
        if (isMounted) {
          setCurrentBalance(null);
        }
      }
    };

    void loadBalance();

    return () => {
      isMounted = false;
    };
  }, [isAuthPage, profileData]);

  const handleLogout = async () => {
    removeProfileData();
    setMenuOpen(false);

    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch (error) {
      console.error("Logout fetch failed", error);
    }

    Cookies.remove(COOKIE_NAMES.ACCESS, { path: "/" });
    Cookies.remove(COOKIE_NAMES.REFRESH, { path: "/" });
    Cookies.remove(COOKIE_NAMES.EXPIRES, { path: "/" });

    router.push("/login");
    router.refresh();
  };

  if (isAuthPage) {
    return null;
  }

  return (
    <header className="sticky top-3 z-50 flex w-full justify-center px-3 sm:justify-end sm:px-4">
      <div className="flex w-full max-w-full flex-wrap items-center gap-2.5 rounded-xl border border-white/20 bg-white/40 px-3 py-2 shadow-lg shadow-black/5 backdrop-blur-xl sm:w-auto sm:flex-nowrap sm:gap-4 sm:px-4">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={toggleSideBar}
          className="h-9 w-9 shrink-0 rounded-xl lg:hidden"
          aria-label={isOpen ? "Закрыть меню" : "Открыть меню"}
        >
          <Menu size={18} />
        </Button>

        {profileData ? (
          <>
            <div className="min-w-0 flex-1 leading-tight sm:flex-none sm:text-right">
              <p className="truncate text-left text-[9px] font-bold uppercase tracking-[0.2em] text-slate-400 sm:text-right">
                {profileData.CompanyName || "Загрузка..."}
              </p>

              {currentBalance !== null ? (
                <p className="text-left text-base font-black text-slate-900 sm:text-right sm:text-lg xl:text-xl">
                  {currentBalance.toLocaleString("ru-RU")} ₽
                </p>
              ) : (
                <div className="h-5 w-24 animate-pulse rounded bg-slate-200/60 sm:ml-auto" />
              )}
            </div>

            <div className="ml-auto flex items-center gap-2 sm:gap-2.5">
              <button
                type="button"
                className="relative rounded-lg p-1.5 transition hover:bg-slate-100"
                aria-label="Уведомления"
              >
                <Bell size={18} />
                <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-red-500" />
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className="flex items-center gap-2 rounded-xl py-1 pl-1.5 pr-1 transition hover:bg-slate-100"
                >
                  <div className="flex h-[30px] w-[30px] items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 via-blue-500 to-cyan-500 text-xs font-bold text-white">
                    {profileData.CompanyName?.[0] || "U"}
                  </div>

                  <ChevronDown size={16} className="text-slate-500" />
                </button>

                {menuOpen ? (
                  <div className="absolute right-0 mt-2 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                    <Link
                      href="/settings/profile"
                      className="flex items-center gap-2 px-4 py-3 text-sm transition hover:bg-slate-50"
                    >
                      <Settings size={16} />
                      Кабинет
                    </Link>

                    <button
                      type="button"
                      className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm transition hover:bg-slate-50"
                      onClick={handleLogout}
                    >
                      <LogOut size={16} />
                      Выйти
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-wrap justify-end gap-2 sm:flex-none">
            {PAGES_HEADER.map((page) => (
              <Button key={page.path} asChild variant="ghost" size="sm">
                <Link href={`/${page.path}`}>{page.name}</Link>
              </Button>
            ))}
          </div>
        )}
      </div>
    </header>
  );
}
