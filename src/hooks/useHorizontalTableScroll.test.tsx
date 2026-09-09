import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import ReportTableScrollArea from "@/components/Reports/ReportTableScrollArea";
import { syncHorizontalScroll } from "./useHorizontalTableScroll";

function size(element: Element, clientWidth: number, scrollWidth: number) {
  Object.defineProperties(element, {
    clientWidth: { configurable: true, value: clientWidth },
    scrollWidth: { configurable: true, value: scrollWidth },
  });
}

describe("horizontal table scrolling", () => {
  let resize: () => void;
  afterEach(() => vi.unstubAllGlobals());
  beforeEach(() => {
    resize = () => undefined;
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          resize = callback;
        }
        observe() {}
        disconnect() {}
      },
    );
  });

  it("synchronizes different scrollbar widths at the middle and both ends", () => {
    const top = document.createElement("div");
    const viewport = document.createElement("div");
    size(top, 500, 1500);
    size(viewport, 800, 1500);
    for (const [from, to] of [
      [0, 0],
      [500, 350],
      [1000, 700],
    ]) {
      top.scrollLeft = from;
      syncHorizontalScroll(top, viewport);
      expect(viewport.scrollLeft).toBe(to);
      syncHorizontalScroll(viewport, top);
      expect(top.scrollLeft).toBe(from);
    }
    size(top, 500, 500);
    syncHorizontalScroll(top, viewport);
    expect(viewport.scrollLeft).toBe(0);
  });

  for (const kind of ["table", "report"] as const) {
    it(`${kind}: updates overflow after resizing and removing wide content`, async () => {
      const children = (
        <TableBody>
          <TableRow>
            <TableCell>Длинное наименование</TableCell>
          </TableRow>
        </TableBody>
      );
      const { container, unmount } = render(
        kind === "table" ? (
          <Table style={{ minWidth: 320 }}>{children}</Table>
        ) : (
          <ReportTableScrollArea>
            <table>{children}</table>
          </ReportTableScrollArea>
        ),
      );
      const viewport = container.querySelector<HTMLDivElement>(
        ".table-scroll-shell",
      )!;
      size(viewport, 600, 1400);
      act(() => resize());
      await waitFor(() =>
        expect(container.querySelector(".table-top-scroll")).not.toBeNull(),
      );
      expect(viewport.tabIndex).toBe(0);
      if (kind === "table")
        expect(container.querySelector("table")!.style.minWidth).toBe("320px");
      const top = container.querySelector<HTMLDivElement>(".table-top-scroll")!;
      size(top, 400, 1400);
      top.scrollLeft = 1000;
      fireEvent.scroll(top);
      expect(viewport.scrollLeft).toBe(800);
      viewport.scrollLeft = 0;
      fireEvent.scroll(viewport);
      expect(top.scrollLeft).toBe(0);
      size(viewport, 600, 600);
      act(() => resize());
      await waitFor(() =>
        expect(container.querySelector(".table-top-scroll")).toBeNull(),
      );
      expect(viewport.hasAttribute("tabindex")).toBe(false);
      size(viewport, 300, 600);
      act(() => resize());
      await waitFor(() =>
        expect(container.querySelector(".table-top-scroll")).not.toBeNull(),
      );
      unmount();
    });
  }
});
