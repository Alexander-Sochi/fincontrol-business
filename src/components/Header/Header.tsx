"use client";

import Link from "next/link";
import Cookies from "js-cookie";
import { COOKIE_NAMES } from '@/lib/cookieNames';
import { Button } from "../ui/button";
import { LogOutIcon } from "lucide-react";
import { PAGES_HEADER } from "../../data/pages";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useStore } from "@/store/store";

export default function Header() {
  const [, setIsLoading] = useState(true);
  const { fetchProfileData, removeProfileData } = useStore();
  const profileData = useStore((state) => state.profileData);
  const router = useRouter();
  const pathName = usePathname();

  const isAuthPage = pathName === "/login" || pathName === "/register";

  useEffect(() => {
    if (isAuthPage) removeProfileData();
  }, [isAuthPage]);

  useEffect(() => {
    if (isAuthPage) return;
    const fetchData = async () => {
      setIsLoading(true);
      await fetchProfileData().finally(() => setIsLoading(false));
    };
    fetchData();
  }, [isAuthPage]);

  const handleLogout = () => {
    (async () => {
      removeProfileData();
      try {
        await fetch('/api/auth/logout', { method: 'POST' });
      } catch (e) {
        console.error('Logout fetch failed', e);
      }

      Cookies.remove(COOKIE_NAMES.ACCESS, { path: "/" });
      Cookies.remove(COOKIE_NAMES.REFRESH, { path: "/" });
      Cookies.remove(COOKIE_NAMES.EXPIRES, { path: "/" });

      router.push('/login');
      router.refresh();
    })();
  };

  if (isAuthPage) return null;

  return (
    <header className="sticky top-4 z-50 w-full px-4">
      <div className="flex justify-end items-center
                      bg-white/30 backdrop-blur-md
                      rounded-2xl px-4 py-2">
        {profileData ? (
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center
                            rounded-full
                            bg-gradient-to-br from-indigo-500 to-purple-500
                            text-white font-semibold text-lg">
              {profileData.FirstName?.charAt(0)}
            </div>
            <div className="hidden sm:flex flex-col leading-tight">
              <span className="text-sm font-semibold">
                {profileData.LastName} {profileData.FirstName?.charAt(0)}.
              </span>
              <span className="text-xs text-gray-500">
                {profileData.Email}
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="flex items-center gap-1 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-md transition"
            >
              <LogOutIcon className="h-4 w-4" />
              Выйти
            </Button>
          </div>
        ) : (
          <div className="flex gap-2">
            {PAGES_HEADER.map((page, idx) => (
              <Button 
                key={idx} 
                asChild 
                variant="ghost" 
                size="sm"
              >
                <Link href={`/${page.path}`}>{page.name}</Link>
              </Button>
            ))}
          </div>
        )}
      </div>
    </header>
  );
}