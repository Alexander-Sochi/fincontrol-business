"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

const Table = React.forwardRef<
  HTMLTableElement,
  React.HTMLAttributes<HTMLTableElement> & { scrollHint?: string }
>(({ className, scrollHint, style, ...props }, ref) => {
  const topScrollRef = React.useRef<HTMLDivElement>(null);
  const bottomScrollRef = React.useRef<HTMLDivElement>(null);
  const tableRef = React.useRef<HTMLTableElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [tableWidth, setTableWidth] = React.useState(0);
  const [containerWidth, setContainerWidth] = React.useState(0);
  const [availableHeight, setAvailableHeight] = React.useState<number | null>(null);
  const [hasHorizontalOverflow, setHasHorizontalOverflow] = React.useState(false);
  const isScrollingSyncRef = React.useRef(false);

  React.useImperativeHandle(ref, () => tableRef.current!);

  const shouldFillHeight = className?.includes("table-fill-height");
  const shouldPreserveNaturalWidth = className?.includes("table-natural-width");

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

    const observer = new MutationObserver(() => {
      setTimeout(calculateAvailableHeight, 100);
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
    };
  }, [calculateAvailableHeight, shouldFillHeight]);

  const updateSizes = React.useCallback(() => {
    if (!tableRef.current || !bottomScrollRef.current) return;

    const newTableWidth = tableRef.current.scrollWidth;
    const newContainerWidth = bottomScrollRef.current.clientWidth;

    setHasHorizontalOverflow(newTableWidth > newContainerWidth + 1);

    if (newTableWidth !== tableWidth) {
      setTableWidth(newTableWidth);
    }

    if (newContainerWidth !== containerWidth) {
      setContainerWidth(newContainerWidth);
    }

    requestAnimationFrame(() => {
      const topScroll = topScrollRef.current;
      const bottomScroll = bottomScrollRef.current;

      if (!topScroll || !bottomScroll) return;

      const topScrollChild = topScroll.firstElementChild as HTMLElement | null;
      if (topScrollChild) {
        topScrollChild.style.width = `${newTableWidth}px`;
      }

      const currentScrollLeft = bottomScroll.scrollLeft;
      if (currentScrollLeft > 0) {
        isScrollingSyncRef.current = true;
        topScroll.scrollLeft = currentScrollLeft;
        isScrollingSyncRef.current = false;
      }
    });
  }, [containerWidth, tableWidth]);

  React.useEffect(() => {
    const resizeObserver = new ResizeObserver(() => {
      requestAnimationFrame(updateSizes);
    });

    const mutationObserver = new MutationObserver(() => {
      setTimeout(() => {
        requestAnimationFrame(updateSizes);
      }, 0);
    });

    if (tableRef.current) {
      resizeObserver.observe(tableRef.current);
      mutationObserver.observe(tableRef.current, {
        attributes: true,
        childList: true,
        subtree: true,
        attributeFilter: ["style", "class"],
      });
    }

    if (bottomScrollRef.current) {
      resizeObserver.observe(bottomScrollRef.current);
    }

    updateSizes();

    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    };
  }, [updateSizes]);

  const shouldShowSyncedTopScrollbar = hasHorizontalOverflow;

  React.useEffect(() => {
    const topScroll = topScrollRef.current;
    const bottomScroll = bottomScrollRef.current;

    const handleScroll = (event: Event) => {
      if (isScrollingSyncRef.current) return;

      const target = event.target as HTMLElement;
      const currentPosition = target.scrollLeft;
      const maxScrollLeft = target.scrollWidth - target.clientWidth;

      isScrollingSyncRef.current = true;

      try {
        if (target === topScroll && bottomScroll) {
          bottomScroll.scrollLeft = Math.min(Math.max(currentPosition, 0), maxScrollLeft);
        } else if (target === bottomScroll && topScroll) {
          topScroll.scrollLeft = Math.min(Math.max(currentPosition, 0), maxScrollLeft);
        }
      } finally {
        requestAnimationFrame(() => {
          isScrollingSyncRef.current = false;
        });
      }
    };

    topScroll?.addEventListener("scroll", handleScroll, { passive: true });
    bottomScroll?.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      topScroll?.removeEventListener("scroll", handleScroll);
      bottomScroll?.removeEventListener("scroll", handleScroll);
    };
  }, [shouldShowSyncedTopScrollbar]);

  const resolvedMinWidth =
    shouldPreserveNaturalWidth
      ? undefined
      : tableWidth > 0 || containerWidth > 0
        ? Math.max(tableWidth, containerWidth)
        : undefined;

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
      {shouldShowSyncedTopScrollbar ? (
        <div className="mb-2 rounded-[16px] border border-slate-200/80 bg-white/90 px-2 py-1.5 shadow-[0_10px_24px_-22px_rgba(15,23,42,0.35)] backdrop-blur">
          <div className="flex items-center gap-3">
            {scrollHint ? (
              <div className="hidden shrink-0 items-center gap-1.5 rounded-full border border-blue-100 bg-blue-50/80 px-2.5 py-1 text-[11px] font-medium text-blue-700 sm:inline-flex">
                <span aria-hidden="true">↔</span>
                {scrollHint}
              </div>
            ) : null}
            <div
              ref={topScrollRef}
              className="table-top-scroll h-3 min-w-0 flex-1 overflow-x-auto overflow-y-hidden rounded-full scrollbar-thin"
            >
              <div style={{ width: tableWidth, height: 1 }} />
            </div>
          </div>
        </div>
      ) : null}

      <div
        ref={bottomScrollRef}
        className={`table-scroll-shell w-full max-w-full overflow-x-auto scrollbar-thin ${
          shouldFillHeight ? "flex-1 overflow-y-auto" : ""
        }`}
      >
        <table
          ref={tableRef}
          className={cn("min-w-full caption-bottom text-sm", className)}
          style={
            resolvedMinWidth ? { ...style, minWidth: resolvedMinWidth } : style
          }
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
