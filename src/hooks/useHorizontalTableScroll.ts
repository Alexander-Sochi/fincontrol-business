"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";

// The top scrollbar is narrower because its row also contains a hint.
// Synchronize progress, not pixels, so both bars reach their ends together.
export function syncHorizontalScroll(source: HTMLElement, target: HTMLElement) {
  const sourceRange = source.scrollWidth - source.clientWidth;
  const targetRange = Math.max(0, target.scrollWidth - target.clientWidth);
  const progress =
    sourceRange > 0
      ? Math.min(1, Math.max(0, source.scrollLeft / sourceRange))
      : 0;
  const nextLeft = progress * targetRange;

  if (Math.abs(target.scrollLeft - nextLeft) > 0.5) {
    target.scrollLeft = nextLeft;
  }
}

export function useHorizontalTableScroll(contentRef: RefObject<HTMLElement>) {
  const topScrollRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const [scrollWidth, setScrollWidth] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(0);
  const [hasOverflow, setHasOverflow] = useState(false);
  const [scrollState, setScrollState] = useState({
    atStart: true,
    atEnd: true,
  });

  const updateScrollState = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const atStart = viewport.scrollLeft <= 1;
    const atEnd =
      viewport.scrollLeft >= viewport.scrollWidth - viewport.clientWidth - 1;
    setScrollState((current) =>
      current.atStart === atStart && current.atEnd === atEnd
        ? current
        : { atStart, atEnd },
    );
  }, []);

  useEffect(() => {
    const content = contentRef.current;
    const viewport = viewportRef.current;
    if (!content || !viewport) return;
    let frame: number | null = null;
    const measure = () => {
      frame = null;
      setScrollWidth(viewport.scrollWidth);
      setViewportWidth(viewport.clientWidth);
      setHasOverflow(viewport.scrollWidth > viewport.clientWidth + 1);
      updateScrollState();
    };
    const schedule = () => {
      if (frame === null) frame = requestAnimationFrame(measure);
    };
    const resizeObserver = new ResizeObserver(schedule);
    const mutationObserver = new MutationObserver(schedule);
    resizeObserver.observe(content);
    resizeObserver.observe(viewport);
    mutationObserver.observe(content, {
      attributes: true,
      childList: true,
      characterData: true,
      subtree: true,
      attributeFilter: ["class", "style"],
    });
    schedule();
    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, [contentRef, updateScrollState]);

  useEffect(() => {
    const viewport = viewportRef.current;
    const top = topScrollRef.current;
    if (!viewport) return;
    const onViewportScroll = () => {
      if (top) syncHorizontalScroll(viewport, top);
      updateScrollState();
    };
    const onTopScroll = () => {
      if (top) syncHorizontalScroll(top, viewport);
      updateScrollState();
    };
    onViewportScroll();
    viewport.addEventListener("scroll", onViewportScroll, { passive: true });
    top?.addEventListener("scroll", onTopScroll, { passive: true });
    return () => {
      viewport.removeEventListener("scroll", onViewportScroll);
      top?.removeEventListener("scroll", onTopScroll);
    };
  }, [hasOverflow, scrollWidth, viewportWidth, updateScrollState]);

  return { topScrollRef, viewportRef, scrollWidth, hasOverflow, scrollState };
}
