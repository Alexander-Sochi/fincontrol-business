"use client";

import * as React from "react";

import { cn } from "@/lib/utils";
import { useHorizontalTableScroll } from "@/hooks/useHorizontalTableScroll";

const Table = React.forwardRef<
  HTMLTableElement,
  React.HTMLAttributes<HTMLTableElement> & { scrollHint?: string }
>(({ className, scrollHint, style, ...props }, ref) => {
  const tableRef = React.useRef<HTMLTableElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const {
    topScrollRef,
    viewportRef: bottomScrollRef,
    scrollWidth: tableWidth,
    hasOverflow: hasHorizontalOverflow,
  } = useHorizontalTableScroll(tableRef);
  const [availableHeight, setAvailableHeight] = React.useState<number | null>(
    null,
  );

  React.useImperativeHandle(ref, () => tableRef.current!);

  const shouldFillHeight = className?.includes("table-fill-height");

  const calculateAvailableHeight = React.useCallback(() => {
    if (!shouldFillHeight || !containerRef.current) return;

    const containerRect = containerRef.current.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const availableSpace = viewportHeight - containerRect.top - 44;

    setAvailableHeight(Math.max(400, availableSpace));
  }, [shouldFillHeight]);

  React.useEffect(() => {
    if (!shouldFillHeight) return;

    calculateAvailableHeight();

    const handleResize = () => {
      calculateAvailableHeight();
    };

    window.addEventListener("resize", handleResize);

    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const observer = new MutationObserver(() => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(calculateAvailableHeight, 100);
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["style", "class"],
    });

    return () => {
      window.removeEventListener("resize", handleResize);
      observer.disconnect();
      clearTimeout(timeoutId);
    };
  }, [calculateAvailableHeight, shouldFillHeight]);

  return (
    <div
      ref={containerRef}
      className="flex w-full min-w-0 flex-col"
      style={
        shouldFillHeight && availableHeight
          ? { minHeight: `${availableHeight}px` }
          : undefined
      }
    >
      {hasHorizontalOverflow ? (
        <div className="mb-2 rounded-[16px] border border-slate-200/80 bg-white/90 px-2 py-1.5 shadow-[0_10px_24px_-22px_rgba(15,23,42,0.35)] backdrop-blur">
          <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap sm:gap-3">
            {scrollHint ? (
              <div className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-blue-100 bg-blue-50/80 px-2.5 py-1 text-[11px] font-medium text-blue-700">
                <span aria-hidden="true">↔</span>
                {scrollHint}
              </div>
            ) : null}
            <div
              ref={topScrollRef}
              aria-hidden="true"
              tabIndex={-1}
              className="table-top-scroll scrollbar-thin h-3 min-w-[60px] flex-1 overflow-x-auto overflow-y-hidden rounded-full"
            >
              <div style={{ width: tableWidth, height: 1 }} />
            </div>
          </div>
        </div>
      ) : null}

      <div
        ref={bottomScrollRef}
        tabIndex={hasHorizontalOverflow ? 0 : undefined}
        role={hasHorizontalOverflow ? "region" : undefined}
        aria-label={
          hasHorizontalOverflow
            ? (scrollHint ?? "Таблица с горизонтальной прокруткой")
            : undefined
        }
        className={`table-scroll-shell scrollbar-thin w-full max-w-full overflow-x-auto ${
          shouldFillHeight ? "flex-1 overflow-y-auto" : ""
        }`}
      >
        <table
          ref={tableRef}
          className={cn("min-w-full caption-bottom text-sm", className)}
          style={style}
          {...props}
        />
      </div>
    </div>
  );
});
Table.displayName = "Table";

const TableHeader = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <thead ref={ref} className={cn("[&_tr]:border-b", className)} {...props} />
));
TableHeader.displayName = "TableHeader";

const TableBody = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tbody
    ref={ref}
    className={cn("[&_tr:last-child]:border-0", className)}
    {...props}
  />
));
TableBody.displayName = "TableBody";

const TableFooter = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tfoot
    ref={ref}
    className={cn(
      "border-t bg-muted/50 font-medium [&>tr]:last:border-b-0",
      className,
    )}
    {...props}
  />
));
TableFooter.displayName = "TableFooter";

const TableRow = React.forwardRef<
  HTMLTableRowElement,
  React.HTMLAttributes<HTMLTableRowElement>
>(({ className, ...props }, ref) => (
  <tr
    ref={ref}
    className={cn(
      "border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted",
      className,
    )}
    {...props}
  />
));
TableRow.displayName = "TableRow";

const TableHead = React.forwardRef<
  HTMLTableCellElement,
  React.ThHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <th
    ref={ref}
    className={cn(
      "h-10 min-w-[120px] whitespace-nowrap px-3 py-3 text-left align-middle text-xs font-medium text-muted-foreground sm:min-w-[140px] sm:px-4 [&:has([role=checkbox])]:min-w-[64px] [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
      className,
    )}
    {...props}
  />
));
TableHead.displayName = "TableHead";

const TableCell = React.forwardRef<
  HTMLTableCellElement,
  React.TdHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <td
    ref={ref}
    className={cn(
      "min-w-[120px] p-3 align-middle text-sm sm:min-w-[140px] sm:p-4 [&:has([role=checkbox])]:min-w-[64px] [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
      className,
    )}
    {...props}
  />
));
TableCell.displayName = "TableCell";

const TableCaption = React.forwardRef<
  HTMLTableCaptionElement,
  React.HTMLAttributes<HTMLTableCaptionElement>
>(({ className, ...props }, ref) => (
  <caption
    ref={ref}
    className={cn("mt-4 text-sm text-muted-foreground", className)}
    {...props}
  />
));
TableCaption.displayName = "TableCaption";

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
};
