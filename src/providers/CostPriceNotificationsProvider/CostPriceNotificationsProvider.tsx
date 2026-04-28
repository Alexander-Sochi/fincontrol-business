"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Cookies from "js-cookie";
import { AlertCircle, ArrowRight } from "lucide-react";
import { toast } from "sonner";

import { fetchCostPriceNotFilledCount } from "@/lib/costPrice";
import { COOKIE_NAMES } from "@/lib/cookieNames";

const COST_PRICE_PATH = "/data-input/cost";
const TOAST_ID = "cost-price-not-filled";

function hasAccessToken() {
  return Boolean(Cookies.get(COOKIE_NAMES.ACCESS));
}

export default function CostPriceNotificationsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    if (pathname === COST_PRICE_PATH) {
      toast.dismiss(TOAST_ID);
      return;
    }

    if (!hasAccessToken()) {
      const timerId = window.setTimeout(() => {
        setRetryTick((value) => value + 1);
      }, 5000);

      return () => window.clearTimeout(timerId);
    }

    let cancelled = false;

    const checkNotFilledCount = async () => {
      try {
        const count = await fetchCostPriceNotFilledCount();

        if (cancelled) {
          return;
        }

        if (count <= 0) {
          toast.dismiss(TOAST_ID);
          return;
        }

        toast(
          <div className="flex gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div className="space-y-2">
              <div className="text-sm font-semibold text-slate-900">
                Есть незаполненные позиции
              </div>
              <p className="max-w-sm text-sm leading-5 text-slate-600">
                В разделе «Себестоимость» осталось <b>{count}</b>{" "}
                {count === 1 ? "позиция" : count < 5 ? "позиции" : "позиций"}{" "}
                без значения.
              </p>
              <Link
                href={COST_PRICE_PATH}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
              >
                Открыть страницу
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>,
          {
            id: TOAST_ID,
            duration: 12000,
            className:
              "border border-slate-200 bg-white p-4 shadow-[0_18px_50px_-28px_rgba(15,23,42,0.4)]",
          },
        );
      } catch (error) {
        console.error("Failed to check cost price not filled count:", error);
      }
    };

    void checkNotFilledCount();

    return () => {
      cancelled = true;
    };
  }, [pathname, retryTick]);

  return <>{children}</>;
}
