"use client";

import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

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
  const topScrollRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const isSyncingScrollRef = useRef(false);
  const [scrollWidth, setScrollWidth] = useState(minWidth ?? 0);
  const [hasOverflow, setHasOverflow] = useState(false);
  const [scrollState, setScrollState] = useState({
    atStart: true,
    atEnd: true,
  });

  const updateScrollState = useCallback(() => {
    const viewport = viewportRef.current;

    if (!viewport) {
      return;
    }

    const maxScrollLeft = viewport.scrollWidth - viewport.clientWidth;

    setScrollState({
      atStart: viewport.scrollLeft <= 1,
      atEnd: viewport.scrollLeft >= maxScrollLeft - 1,
    });
  }, []);

  const updateMeasurements = useCallback(() => {
    const viewport = viewportRef.current;
    const content = contentRef.current;

    if (!viewport || !content) {
      return;
    }

    const nextScrollWidth = Math.max(
      content.scrollWidth,
      content.offsetWidth,
      minWidth ?? 0,
    );
    const nextHasOverflow = nextScrollWidth > viewport.clientWidth + 1;

    setScrollWidth(nextScrollWidth);
    setHasOverflow(nextHasOverflow);

    const topScrollChild = topScrollRef.current
      ?.firstElementChild as HTMLElement | null;

    if (topScrollChild) {
      topScrollChild.style.width = `${nextScrollWidth}px`;
    }

    if (topScrollRef.current) {
      topScrollRef.current.scrollLeft = viewport.scrollLeft;
    }

    updateScrollState();
  }, [minWidth, updateScrollState]);

  useEffect(() => {
    const viewport = viewportRef.current;
    const content = contentRef.current;

    if (!viewport || !content) {
      return;
    }

    const resizeObserver = new ResizeObserver(() => {
      requestAnimationFrame(updateMeasurements);
    });
    const mutationObserver = new MutationObserver(() => {
      requestAnimationFrame(updateMeasurements);
    });

    resizeObserver.observe(viewport);
    resizeObserver.observe(content);
    mutationObserver.observe(content, {
      attributes: true,
      childList: true,
      subtree: true,
      attributeFilter: ["class", "style"],
    });

    updateMeasurements();

    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    };
  }, [updateMeasurements]);

  useEffect(() => {
    const topScroll = topScrollRef.current;
    const viewport = viewportRef.current;

    if (!viewport) {
      return;
    }

    const handleScroll = (event: Event) => {
      if (isSyncingScrollRef.current) {
        return;
      }

      const source = event.currentTarget as HTMLDivElement;
      const target = source === topScroll ? viewport : topScroll;

      updateScrollState();

      if (!target) {
        return;
      }

      isSyncingScrollRef.current = true;
      target.scrollLeft = source.scrollLeft;

      requestAnimationFrame(() => {
        isSyncingScrollRef.current = false;
        updateScrollState();
      });
    };

    topScroll?.addEventListener("scroll", handleScroll, { passive: true });
    viewport.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      topScroll?.removeEventListener("scroll", handleScroll);
      viewport.removeEventListener("scroll", handleScroll);
    };
  }, [hasOverflow, updateScrollState]);

  return (
    <div
      className={cn(
        "relative min-w-0 overflow-hidden rounded-[20px] bg-white/90",
        className,
      )}
    >
      {hasOverflow ? (
        <div className="border-b border-slate-200/70 bg-white/95 px-3 py-2">
          <div className="flex items-center gap-3">
            <div className="hidden shrink-0 items-center gap-1.5 rounded-full border border-blue-100 bg-blue-50/80 px-2.5 py-1 text-[11px] font-medium text-blue-700 sm:inline-flex">
              <span aria-hidden="true">↔</span>
              {hint}
            </div>
            <div
              ref={topScrollRef}
              className="table-top-scroll scrollbar-thin h-3 min-w-0 flex-1 overflow-x-auto overflow-y-hidden rounded-full"
              aria-hidden="true"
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
