"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { fetchNotFilledQuantities } from "@/lib/getNotFilledQuantities";
import { usePathname } from "next/navigation";
import Cookies from "js-cookie";
import { COOKIE_NAMES } from '@/lib/cookieNames';
import { AlertTriangle } from "lucide-react";

export const NotificationsQuantitiesProvider: React.FC<{
  children: React.ReactNode;
}> = ({ children }) => {
  const pathname = usePathname();
  const [tryAgain, setTryAgain] = useState(false);

  useEffect(() => {
    const isAuth = () => {
      const token = Cookies.get(COOKIE_NAMES.ACCESS);
      return !!token;
    };

    const showNotification = async () => {
      try {
        const pageCostPricePathname = "/data-input/cost";
        const count = await fetchNotFilledQuantities();

        if (count > 0 && pageCostPricePathname !== pathname) {
          toast(
            <div className="flex gap-4">
              {/* ICON */}
              <div
                className="
                  flex h-10 w-10 shrink-0 items-center justify-center
                  rounded-xl text-blue-600
                "
              >
                <AlertTriangle className="h-5 w-5" />
              </div>

              {/* CONTENT */}
              <div className="flex flex-col gap-2">
                <div className="text-sm font-semibold text-slate-900">
                  Не заполнены данные
                </div>

                <div className="text-sm text-slate-600 leading-snug">
                  В таблице <span className="font-medium">«Себестоимость»</span>{" "}
                  есть незаполненные позиции:{" "}
                  <span className="font-semibold text-slate-900">
                    {count} шт.
                  </span>
                </div>

                <div>
                  <a
                    href="/data-input/cost"
                    className="
                      inline-flex items-center
                      rounded-lg
                      bg-blue-600 px-3 py-1.5
                      text-sm font-medium text-white
                      hover:bg-blue-700
                      transition
                    "
                  >
                    Перейти к таблице
                  </a>
                </div>
              </div>
            </div>,
            {
              duration: 8000,
              className: `
                bg-white
                border border-slate-200
                shadow-lg
                rounded-2xl
                p-4
              `,
            }
          );
        }
      } catch (error) {
        console.error(
          "Failed to check not filled quantities data:",
          error
        );
      }
    };

    if (isAuth()) {
      showNotification();
      setTryAgain(false);
    } else {
      const timer = setTimeout(() => {
        setTryAgain((prev) => !prev);
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [tryAgain, pathname]);

  return <>{children}</>;
};
