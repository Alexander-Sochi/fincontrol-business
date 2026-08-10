"use client";

import { RefObject, useCallback, useEffect, useState } from "react";

export type FloatingTableHeaderLayout = {
  isVisible: boolean;
  left: number;
  top: number;
  width: number;
  height: number;
  scrollLeft: number;
  scrollWidth: number;
};

type UseFloatingTableHeaderOptions = {
  active?: boolean;
  containerRef: RefObject<HTMLElement>;
  headerRef: RefObject<HTMLElement>;
  scrollContainerRef?: RefObject<HTMLElement>;
  scrollContainerSelector?: string;
  stickToScrollContainerTop?: boolean;
  top?: number | (() => number);
};

const EMPTY_FLOATING_HEADER: FloatingTableHeaderLayout = {
  isVisible: false,
  left: 0,
  top: 0,
  width: 0,
  height: 0,
  scrollLeft: 0,
  scrollWidth: 0,
};

const roundLayoutValue = (value: number) => Math.round(value * 100) / 100;

const isSameLayout = (
  current: FloatingTableHeaderLayout,
  next: FloatingTableHeaderLayout,
) =>
  current.isVisible === next.isVisible &&
  current.left === next.left &&
  current.top === next.top &&
  current.width === next.width &&
  current.height === next.height &&
  current.scrollLeft === next.scrollLeft &&
  current.scrollWidth === next.scrollWidth;

const getDefaultFloatingTableHeaderTop = () => {
  if (typeof document === "undefined") {
    return 0;
  }

  const appHeader = document.querySelector<HTMLElement>("body header");
  if (!appHeader) {
    return 0;
  }

  const headerRect = appHeader.getBoundingClientRect();

  if (headerRect.bottom <= 0 || headerRect.top > 96) {
    return 0;
  }

  if (appHeader.dataset.appHeaderCompact === "true") {
    const isJournalTableHeaderDocked =
      document.body.dataset.journalTableHeaderDocked === "true";

    return Math.ceil(headerRect.top + (isJournalTableHeaderDocked ? 0 : 4));
  }

  return Math.ceil(headerRect.bottom + 6);
};

export function useFloatingTableHeader({
  active = true,
  containerRef,
  headerRef,
  scrollContainerRef,
  scrollContainerSelector = ".table-scroll-shell",
  stickToScrollContainerTop = true,
  top = getDefaultFloatingTableHeaderTop,
}: UseFloatingTableHeaderOptions) {
  const [layout, setLayout] = useState<FloatingTableHeaderLayout>(
    EMPTY_FLOATING_HEADER,
  );

  const getScrollContainer = useCallback(() => {
    const container = containerRef.current;

    if (!container) {
      return null;
    }

    return (
      scrollContainerRef?.current ??
      (scrollContainerSelector
        ? container.querySelector<HTMLElement>(scrollContainerSelector)
        : container)
    );
  }, [containerRef, scrollContainerRef, scrollContainerSelector]);

  const updateLayout = useCallback(() => {
    const container = containerRef.current;
    const header = headerRef.current;
    const scrollContainer = getScrollContainer();

    if (!active || !container || !header || !scrollContainer) {
      setLayout((current) =>
        current.isVisible ? EMPTY_FLOATING_HEADER : current,
      );
      return;
    }

    const containerRect = container.getBoundingClientRect();
    const headerRect = header.getBoundingClientRect();
    const scrollRect = scrollContainer.getBoundingClientRect();
    const headerHeight = roundLayoutValue(headerRect.height);
    const resolvedTop = typeof top === "function" ? top() : top;
    const stickyTop = stickToScrollContainerTop
      ? Math.max(resolvedTop, scrollRect.top)
      : resolvedTop;

    if (headerHeight <= 0 || scrollRect.width <= 0) {
      setLayout((current) =>
        current.isVisible ? EMPTY_FLOATING_HEADER : current,
      );
      return;
    }

    const isVisible =
      headerRect.top < stickyTop &&
      containerRect.bottom > stickyTop + headerHeight &&
      scrollRect.bottom > stickyTop + headerHeight;

    const nextLayout: FloatingTableHeaderLayout = isVisible
      ? {
          isVisible: true,
          left: roundLayoutValue(scrollRect.left),
          top: roundLayoutValue(stickyTop),
          width: roundLayoutValue(scrollRect.width),
          height: headerHeight,
          scrollLeft: roundLayoutValue(scrollContainer.scrollLeft),
          scrollWidth: roundLayoutValue(scrollContainer.scrollWidth),
        }
      : EMPTY_FLOATING_HEADER;

    setLayout((current) =>
      isSameLayout(current, nextLayout) ? current : nextLayout,
    );
  }, [
    active,
    containerRef,
    getScrollContainer,
    headerRef,
    stickToScrollContainerTop,
    top,
  ]);

  useEffect(() => {
    updateLayout();

    if (!active) {
      return undefined;
    }

    const container = containerRef.current;
    const header = headerRef.current;
    const scrollContainer = getScrollContainer();

    if (!container || !header || !scrollContainer) {
      return undefined;
    }

    let animationFrame: number | null = null;

    const requestUpdate = () => {
      if (animationFrame !== null) {
        return;
      }

      animationFrame = window.requestAnimationFrame(() => {
        animationFrame = null;
        updateLayout();
      });
    };

    window.addEventListener("scroll", requestUpdate, { passive: true });
    document.addEventListener("scroll", requestUpdate, {
      capture: true,
      passive: true,
    });
    window.addEventListener("resize", requestUpdate);
    scrollContainer.addEventListener("scroll", requestUpdate, {
      passive: true,
    });
    const intervalId = window.setInterval(requestUpdate, 250);

    const resizeObserver =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(requestUpdate);

    resizeObserver?.observe(container);
    resizeObserver?.observe(header);
    resizeObserver?.observe(scrollContainer);

    return () => {
      if (animationFrame !== null) {
        window.cancelAnimationFrame(animationFrame);
      }

      window.removeEventListener("scroll", requestUpdate);
      document.removeEventListener("scroll", requestUpdate, {
        capture: true,
      });
      window.removeEventListener("resize", requestUpdate);
      scrollContainer.removeEventListener("scroll", requestUpdate);
      window.clearInterval(intervalId);
      resizeObserver?.disconnect();
    };
  }, [
    active,
    containerRef,
    getScrollContainer,
    headerRef,
    updateLayout,
  ]);

  return layout;
}
