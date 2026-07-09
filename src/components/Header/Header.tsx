"use client";

import Cookies from "js-cookie";
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { PAGES_HEADER } from "../../data/pages";
import { Button } from "../ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";

import { whatsNewEntries } from "@/data/whatsNew";
import { fetchCurrentAccountsBalance } from "@/lib/balances";
import { COOKIE_NAMES } from "@/lib/cookieNames";
import { isPublicShellPath } from "@/lib/publicRoutes";
import { useSideBar } from "@/providers/SideBarContext/SideBarContext";
import { useNotificationStore } from "@/store/notificationStore";
import { useStore } from "@/store/store";

const WHATS_NEW_SEEN_STORAGE_KEY = "fincontrol-whats-new-seen-id";
const QUICK_WHATS_NEW_LIMIT = 3;
const CLIENT_BOOT_TIMESTAMP = Date.now();

const formatNotificationTime = (value: string) =>
  new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));

export default function Header() {
  const [, setIsLoading] = useState(true);

  const { fetchProfileData, removeProfileData } = useStore();
  const profileData = useStore((state) => state.profileData);
  const { isOpen, toggleSideBar } = useSideBar();

  const pathName = usePathname();
  const router = useRouter();

  const [currentBalance, setCurrentBalance] = useState<number | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [seenWhatsNewId, setSeenWhatsNewId] = useState<string | null>(null);

  const notifications = useNotificationStore((state) => state.items);
  const clearNotifications = useNotificationStore((state) => state.clearAll);
  const markAllNotificationsAsRead = useNotificationStore(
    (state) => state.markAllAsRead,
  );
  const removeNotification = useNotificationStore(
    (state) => state.removeNotification,
  );

  const latestWhatsNewEntry = whatsNewEntries[0] ?? null;
  const quickWhatsNewEntries = whatsNewEntries.slice(0, QUICK_WHATS_NEW_LIMIT);
  const seenWhatsNewIndex = seenWhatsNewId
    ? whatsNewEntries.findIndex((entry) => entry.id === seenWhatsNewId)
    : -1;
  const unreadWhatsNewCount =
    seenWhatsNewIndex === -1
      ? whatsNewEntries.length
      : Math.max(0, seenWhatsNewIndex);
  const unreadNotificationsCount = notifications.filter(
    (item) => !item.read,
  ).length;
  const totalUnreadCount = unreadNotificationsCount + unreadWhatsNewCount;
  const isAuthPage = isPublicShellPath(pathName);
  const licenseExpiresAt = profileData?.LicenseDateStop
    ? new Date(profileData.LicenseDateStop).getTime()
    : null;
  const isLicenseExpired =
    licenseExpiresAt !== null &&
    !Number.isNaN(licenseExpiresAt) &&
    licenseExpiresAt < CLIENT_BOOT_TIMESTAMP;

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

    if (isLicenseExpired) {
      return;
    }

    let isMounted = true;

    const loadBalance = async () => {
      try {
        const balance = await fetchCurrentAccountsBalance({ silent: true });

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
  }, [isAuthPage, isLicenseExpired, profileData]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const storedSeenWhatsNewId = window.localStorage.getItem(
      WHATS_NEW_SEEN_STORAGE_KEY,
    );

    if (!storedSeenWhatsNewId) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setSeenWhatsNewId(storedSeenWhatsNewId);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, []);

  const handleNotificationsOpenChange = (nextOpen: boolean) => {
    setNotificationsOpen(nextOpen);

    if (!nextOpen) {
      return;
    }

    markAllNotificationsAsRead();

    if (latestWhatsNewEntry && typeof window !== "undefined") {
      window.localStorage.setItem(
        WHATS_NEW_SEEN_STORAGE_KEY,
        latestWhatsNewEntry.id,
      );
      setSeenWhatsNewId(latestWhatsNewEntry.id);
    }
  };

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
    <header className="sticky top-1.5 z-50 flex w-full justify-center px-0 min-[1200px]:justify-end min-[1450px]:top-2">
      <div className="flex w-full max-w-full flex-wrap items-center gap-1.5 rounded-[18px] border border-white/20 bg-white/40 px-2.5 py-1.5 shadow-lg shadow-black/5 backdrop-blur-xl sm:gap-2 sm:px-3 min-[1200px]:w-auto min-[1200px]:flex-nowrap min-[1366px]:gap-2.5 min-[1366px]:px-3.5 min-[1450px]:gap-3.5 min-[1450px]:rounded-[20px] min-[1450px]:px-4 min-[1450px]:py-2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => toggleSideBar()}
          className="h-[34px] w-[34px] shrink-0 rounded-xl min-[1200px]:hidden min-[1450px]:h-9 min-[1450px]:w-9"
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

              {currentBalance !== null && !isLicenseExpired ? (
                <p className="text-left text-[0.95rem] font-black text-slate-900 sm:text-right sm:text-[1rem] min-[1366px]:text-[1.08rem] min-[1450px]:text-[1.15rem] min-[1920px]:text-xl">
                  {currentBalance.toLocaleString("ru-RU")} ₽
                </p>
              ) : isLicenseExpired ? (
                <p className="text-left text-[0.78rem] font-semibold text-amber-700 sm:text-right">
                  Тариф истёк
                </p>
              ) : (
                <div className="h-5 w-24 animate-pulse rounded bg-slate-200/60 sm:ml-auto" />
              )}
            </div>

            <div className="ml-auto flex items-center gap-2 sm:gap-2.5">
              <Popover
                open={notificationsOpen}
                onOpenChange={handleNotificationsOpenChange}
              >
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className="relative rounded-lg p-1.5 transition hover:bg-slate-100"
                    aria-label="Уведомления"
                  >
                    <Bell size={18} />

                    {totalUnreadCount > 0 ? (
                      <span className="absolute -right-1.5 -top-1.5 inline-flex min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-4 text-white">
                        {totalUnreadCount > 9 ? "9+" : totalUnreadCount}
                      </span>
                    ) : null}
                  </button>
                </PopoverTrigger>

                <PopoverContent
                  align="end"
                  sideOffset={10}
                  className="w-[min(420px,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white/95 p-0 shadow-2xl shadow-slate-900/10 backdrop-blur"
                >
                  <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Обновления и уведомления
                      </p>
                      <p className="text-xs text-slate-500">
                        Сначала новое в платформе, ниже служебные сообщения.
                      </p>
                    </div>

                    {unreadWhatsNewCount > 0 ? (
                      <span className="inline-flex shrink-0 items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-700">
                        {unreadWhatsNewCount > 9 ? "9+" : unreadWhatsNewCount}{" "}
                        new
                      </span>
                    ) : null}
                  </div>

                  <div className="max-h-[480px] overflow-y-auto overscroll-contain">
                    <div className="border-b border-slate-100 px-4 py-4">
                      <div className="mb-3 flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            Что нового
                          </p>
                          <p className="text-xs text-slate-500">
                            Показываем {quickWhatsNewEntries.length} последних
                            обновления платформы.
                          </p>
                        </div>

                        {latestWhatsNewEntry ? (
                          <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-500">
                            {latestWhatsNewEntry.displayDate}
                          </span>
                        ) : null}
                      </div>

                      <div className="space-y-3">
                        {quickWhatsNewEntries.map((entry, index) => {
                          const isFresh =
                            seenWhatsNewIndex === -1
                              ? true
                              : index < seenWhatsNewIndex;

                          return (
                            <Link
                              key={entry.id}
                              href={entry.href}
                              onClick={() => setNotificationsOpen(false)}
                              className="block rounded-2xl border border-blue-100 bg-[linear-gradient(180deg,rgba(239,246,255,0.85),rgba(255,255,255,0.96))] p-4 transition hover:border-blue-200 hover:shadow-[0_20px_40px_-28px_rgba(59,130,246,0.28)]"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <span className="inline-flex items-center rounded-full border border-blue-200 bg-white/90 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-blue-700">
                                    {entry.badge}
                                  </span>
                                  <p className="mt-2 text-sm font-semibold leading-5 text-slate-900">
                                    {entry.title}
                                  </p>
                                  <p className="mt-2 text-xs leading-5 text-slate-500">
                                    {entry.bullets[0]}
                                  </p>
                                </div>

                                <div className="flex flex-col items-end gap-2">
                                  {isFresh ? (
                                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-700">
                                      new
                                    </span>
                                  ) : null}
                                  <Sparkles className="h-4 w-4 text-blue-500" />
                                </div>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </div>

                    <div className="px-4 py-4">
                      <div className="mb-3 flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            Системные уведомления
                          </p>
                          <p className="text-xs text-slate-500">
                            Здесь сохраняются важные сообщения о работе сервиса.
                          </p>
                        </div>

                        {notifications.length > 0 ? (
                          <button
                            type="button"
                            onClick={clearNotifications}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                          >
                            <Trash2 size={14} />
                            Очистить
                          </button>
                        ) : null}
                      </div>

                      {notifications.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/80 px-4 py-6 text-center">
                          <p className="text-sm font-medium text-slate-700">
                            Ошибок пока нет
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            Когда система поймает важное сообщение, оно появится
                            здесь.
                          </p>
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-100 bg-white">
                          {notifications.map((notification) => (
                            <div
                              key={notification.id}
                              className="flex gap-3 px-4 py-3"
                            >
                              <div className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-rose-500" />

                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-slate-900">
                                      {notification.title}
                                    </p>

                                    {notification.description ? (
                                      <p className="mt-1 break-words text-xs leading-5 text-slate-500">
                                        {notification.description}
                                      </p>
                                    ) : null}
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      removeNotification(notification.id)
                                    }
                                    className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                                    aria-label="Удалить уведомление"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>

                                <p className="mt-2 text-[11px] font-medium text-slate-400">
                                  {formatNotificationTime(
                                    notification.createdAt,
                                  )}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </PopoverContent>
              </Popover>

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
                      onClick={() => setMenuOpen(false)}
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
