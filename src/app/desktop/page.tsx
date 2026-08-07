"use client";

import { useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";

import InstructionsButton from "@/components/Buttons/Instructions/Instructions";
import DesktopDashboardView from "@/components/Desktop/DesktopDashboardView";
import EmptyState from "@/components/EmptyState/EmptyState";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getDesktopDashboard,
  type DesktopDashboardResponse,
} from "@/lib/desktopDashboard";

type DesktopDashboardState =
  | {
      status: "loading";
    }
  | {
      status: "success";
      data: DesktopDashboardResponse;
    }
  | {
      status: "error";
      message: string;
    };

export default function DesktopPage() {
  const [state, setState] = useState<DesktopDashboardState>({
    status: "loading",
  });

  useEffect(() => {
    let isCancelled = false;

    const loadDashboard = async () => {
      try {
        const data = await getDesktopDashboard();

        if (!isCancelled) {
          setState({
            status: "success",
            data,
          });
        }
      } catch (error) {
        if (!isCancelled) {
          setState({
            status: "error",
            message:
              error instanceof Error
                ? error.message
                : "Не удалось загрузить показатели рабочего стола.",
          });
        }
      }
    };

    void loadDashboard();

    return () => {
      isCancelled = true;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <InstructionsButton href="/knowledge-base" />
      </div>

      {state.status === "loading" ? <DesktopDashboardSkeleton /> : null}

      {state.status === "error" ? (
        <div className="pb-12 pt-6">
          <EmptyState
            title="Рабочий стол пока недоступен"
            description={state.message}
            icon={<AlertCircle className="h-5 w-5" />}
            height="h-[320px]"
          />
        </div>
      ) : null}

      {state.status === "success" ? (
        <DesktopDashboardView data={state.data} />
      ) : null}
    </div>
  );
}

function DesktopDashboardSkeleton() {
  return (
    <div className="space-y-6 pb-12 pt-6" aria-busy="true" aria-live="polite">
      <Card className="app-hero-shell overflow-hidden rounded-[22px] border border-slate-200/70 bg-white shadow-[0_28px_80px_-36px_rgba(15,23,42,0.35)] min-[1920px]:rounded-[28px]">
        <div className="app-hero-surface px-4 py-5 md:px-5 md:py-6 xl:px-6 xl:py-6">
          <Skeleton className="h-6 w-28 bg-white/25" />
          <Skeleton className="mt-4 h-10 w-80 max-w-full bg-white/25" />
          <Skeleton className="mt-3 h-5 w-full max-w-2xl bg-white/20" />
          <div className="mt-5 flex gap-2">
            <Skeleton className="h-8 w-40 rounded-full bg-white/20" />
            <Skeleton className="h-8 w-44 rounded-full bg-white/20" />
          </div>
        </div>
      </Card>

      {Array.from({ length: 3 }, (_, sectionIndex) => (
        <Card
          key={`desktop-skeleton-section-${sectionIndex}`}
          className="overflow-hidden rounded-[32px] border border-slate-200 bg-white/95 shadow-[0_30px_80px_-55px_rgba(15,23,42,0.36)]"
        >
          <div className="border-b border-slate-200 px-6 py-6">
            <Skeleton className="h-11 w-11 rounded-2xl" />
            <Skeleton className="mt-4 h-5 w-52" />
            <Skeleton className="mt-4 h-4 w-full max-w-3xl" />
          </div>

          <div className="grid gap-4 p-4 sm:p-6 md:grid-cols-2 min-[1366px]:grid-cols-4">
            {Array.from({ length: 4 }, (_, cardIndex) => (
              <div
                key={`desktop-skeleton-card-${sectionIndex}-${cardIndex}`}
                className="rounded-[28px] border border-slate-200 bg-white/90 p-5 shadow-[0_18px_45px_-36px_rgba(15,23,42,0.24)]"
              >
                <Skeleton className="h-4 w-32" />
                <Skeleton className="mt-4 h-9 w-40" />
                <Skeleton className="mt-4 h-4 w-48" />
              </div>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}
