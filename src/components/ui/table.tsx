"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

const Table = React.forwardRef<
  HTMLTableElement,
  React.HTMLAttributes<HTMLTableElement>
>(({ className, ...props }, ref) => {
  const topScrollRef = React.useRef<HTMLDivElement>(null);
  const bottomScrollRef = React.useRef<HTMLDivElement>(null);
  const tableRef = React.useRef<HTMLTableElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [tableWidth, setTableWidth] = React.useState(0);
  const [containerWidth, setContainerWidth] = React.useState(0);
  const [availableHeight, setAvailableHeight] = React.useState<number | null>(null);
  const isScrollingSyncRef = React.useRef(false);

  React.useImperativeHandle(ref, () => tableRef.current!);

  const shouldFillHeight = className?.includes('table-fill-height');

  const calculateAvailableHeight = React.useCallback(() => {
    if (!shouldFillHeight || !containerRef.current) return;

    const containerRect = containerRef.current.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const availableSpace = viewportHeight - containerRect.top - 44;
    
    setAvailableHeight(Math.max(400, availableSpace));
  }, [shouldFillHeight]);

  React.useEffect(() => {
    if (shouldFillHeight) {
      calculateAvailableHeight();
      
      const handleResize = () => {
        calculateAvailableHeight();
      };

      window.addEventListener('resize', handleResize);
      const observer = new MutationObserver(() => {
        setTimeout(calculateAvailableHeight, 100);
      });

      if (containerRef.current) {
        observer.observe(document.body, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['style', 'class']
        });
      }

      return () => {
        window.removeEventListener('resize', handleResize);
        observer.disconnect();
      };
    }
  }, [shouldFillHeight, calculateAvailableHeight]);

  const updateSizes = React.useCallback(() => {
    if (tableRef.current && bottomScrollRef.current) {
      const newTableWidth = tableRef.current.scrollWidth;
      const newContainerWidth = bottomScrollRef.current.clientWidth;
      if (newTableWidth !== tableWidth || newContainerWidth !== containerWidth) {
        setTableWidth(newTableWidth);
        setContainerWidth(newContainerWidth);
        requestAnimationFrame(() => {
          const topScroll = topScrollRef.current;
          const bottomScroll = bottomScrollRef.current;

          if (topScroll && bottomScroll) {
            const currentScrollLeft = bottomScroll.scrollLeft;
            const topScrollChild = topScroll.firstElementChild as HTMLElement;
            if (topScrollChild) {
              topScrollChild.style.width = `${newTableWidth}px`;
            }

            if (currentScrollLeft > 0) {
              isScrollingSyncRef.current = true;
              topScroll.scrollLeft = currentScrollLeft;
              isScrollingSyncRef.current = false;
            }
          }
        });
      }
    }
  }, [tableWidth, containerWidth]);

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
        attributeFilter: ['style', 'class']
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

  React.useEffect(() => {
    const topScroll = topScrollRef.current;
    const bottomScroll = bottomScrollRef.current;

    const handleScroll = (e: Event) => {
      if (isScrollingSyncRef.current) return;
      const target = e.target as HTMLElement;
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

    topScroll?.addEventListener('scroll', handleScroll, { passive: true });
    bottomScroll?.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      topScroll?.removeEventListener('scroll', handleScroll);
      bottomScroll?.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const showTopScroll = false;

  return (
    <div 
      ref={containerRef}
      className="flex flex-col w-full"
      style={shouldFillHeight && availableHeight ? { minHeight: `${availableHeight}px` } : undefined}
    >
      <div
        ref={topScrollRef}
        className={`overflow-x-auto h-4 mb-2 scrollbar-thin ${
          showTopScroll ? 'visible' : 'invisible'
        }`}
        style={{ 
          opacity: showTopScroll ? 1 : 0,
          transition: 'opacity 0.2s'
        }}
      >
        <div style={{ width: tableWidth, height: 1 }} />
      </div>

      <div
        ref={bottomScrollRef}
        className={`overflow-x-auto scrollbar-thin ${shouldFillHeight ? 'flex-1 overflow-y-auto' : ''}`}
      >
        <table
          ref={tableRef}
          className={cn("w-full caption-bottom text-sm", className)}
          style={{ minWidth: Math.max(tableWidth, containerWidth) }}
          {...props}
        />
      </div>
    </div>
  );
});
Table.displayName = "Table"

const TableHeader = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <thead ref={ref} className={cn("[&_tr]:border-b", className)} {...props} />
))
TableHeader.displayName = "TableHeader"

const TableBody = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tbody
    ref={ref}
    className={cn("[&_tr:last-child]:border-0", className)}
    {...props}
  />
))
TableBody.displayName = "TableBody"

const TableFooter = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tfoot
    ref={ref}
    className={cn(
      "border-t bg-muted/50 font-medium [&>tr]:last:border-b-0",
      className
    )}
    {...props}
  />
))
TableFooter.displayName = "TableFooter"

const TableRow = React.forwardRef<
  HTMLTableRowElement,
  React.HTMLAttributes<HTMLTableRowElement>
>(({ className, ...props }, ref) => (
  <tr
    ref={ref}
    className={cn(
      "border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted",
      className
    )}
    {...props}
  />
))
TableRow.displayName = "TableRow"

const TableHead = React.forwardRef<
  HTMLTableCellElement,
  React.ThHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <th
    ref={ref}
    className={cn(
      "h-10 px-2 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
      className
    )}
    {...props}
  />
))
TableHead.displayName = "TableHead"

const TableCell = React.forwardRef<
  HTMLTableCellElement,
  React.TdHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <td
    ref={ref}
    className={cn(
      "p-2 align-middle [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px] min-w-[160px] items-center",
      className
    )}
    {...props}
  />
))
TableCell.displayName = "TableCell"

const TableCaption = React.forwardRef<
  HTMLTableCaptionElement,
  React.HTMLAttributes<HTMLTableCaptionElement>
>(({ className, ...props }, ref) => (
  <caption
    ref={ref}
    className={cn("mt-4 text-sm text-muted-foreground", className)}
    {...props}
  />
))
TableCaption.displayName = "TableCaption"

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
}
