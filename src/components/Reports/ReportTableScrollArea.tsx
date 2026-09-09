"use client";

import { type ReactNode, useRef } from "react";
import { useHorizontalTableScroll } from "@/hooks/useHorizontalTableScroll";

import { cn } from "@/lib/utils";

type ReportTableScrollAreaProps = {
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  hint?: string;
  minWidth?: number;
  viewportClassName?: string;
};

export default function ReportTableScrollArea({
  children,
  className,
  contentClassName,
  hint = "Листайте таблицу по горизонтали",
  minWidth,
  viewportClassName,
}: ReportTableScrollAreaProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const { topScrollRef, viewportRef, scrollWidth, hasOverflow, scrollState } =
    useHorizontalTableScroll(contentRef);

  return (
    <div
      className={cn(
        "relative min-w-0 overflow-hidden rounded-[20px] bg-white/90",
        className,
      )}
    >
      {hasOverflow ? (
        <div className="border-b border-slate-200/70 bg-white/95 px-3 py-2">
          <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap sm:gap-3">
            <div className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-blue-100 bg-blue-50/80 px-2.5 py-1 text-[11px] font-medium text-blue-700">
              <span aria-hidden="true">↔</span>
              {hint}
            </div>
            <div
              ref={topScrollRef}
              className="table-top-scroll scrollbar-thin h-3 min-w-[60px] flex-1 overflow-x-auto overflow-y-hidden rounded-full"
              aria-hidden="true"
              tabIndex={-1}
            >
              <div style={{ width: scrollWidth, height: 1 }} />
            </div>
          </div>
        </div>
      ) : null}

      <div
        className={cn(
          "pointer-events-none absolute inset-y-0 left-0 z-30 w-8 bg-gradient-to-r from-white/95 to-transparent transition-opacity duration-200",
          scrollState.atStart ? "opacity-0" : "opacity-100",
        )}
      />
      <div
        className={cn(
          "pointer-events-none absolute inset-y-0 right-0 z-30 w-8 bg-gradient-to-l from-white/95 to-transparent transition-opacity duration-200",
          scrollState.atEnd ? "opacity-0" : "opacity-100",
        )}
      />

      <div
        ref={viewportRef}
        tabIndex={hasOverflow ? 0 : undefined}
        role={hasOverflow ? "region" : undefined}
        aria-label={hasOverflow ? hint : undefined}
        className={cn(
          "table-scroll-shell scrollbar-thin w-full max-w-full overflow-x-auto",
          viewportClassName,
        )}
      >
        <div
          ref={contentRef}
          className={cn("min-w-full", contentClassName)}
          style={minWidth ? { minWidth } : undefined}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
