import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SideBar from "./SideBar";
import { SideBarProvider, useSideBar } from "@/providers/SideBarContext/SideBarContext";

const navigation = vi.hoisted(() => ({ pathname: "/desktop" }));
vi.mock("next/navigation", () => ({ usePathname: () => navigation.pathname }));
vi.mock("@/store/store", () => ({ useStore: () => null }));

function Toggle() {
  const { isOpen, toggleSideBar } = useSideBar();
  return <button aria-expanded={isOpen} onClick={() => toggleSideBar()}>Меню</button>;
}
function App() {
  return <SideBarProvider><Toggle /><SideBar /></SideBarProvider>;
}
function resize(width: number) {
  Object.defineProperty(window, "innerWidth", { configurable: true, value: width });
  window.dispatchEvent(new Event("resize"));
}

describe("mobile navigation", () => {
  const originalWidth = window.innerWidth;
  beforeEach(() => {
    navigation.pathname = "/desktop";
    document.body.style.overflow = "";
  });
  afterEach(() => { resize(originalWidth); });

  it("does not open the drawer or lock scrolling when a laptop window becomes narrow", () => {
    resize(1366);
    render(<App />);
    act(() => resize(390));
    expect(screen.getByRole("button", { name: "Меню" })).toHaveAttribute("aria-expanded", "false");
    expect(document.body.style.overflow).toBe("");
  });

  it("closes the mobile drawer on navigation", () => {
    resize(390);
    const { rerender } = render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Меню" }));
    expect(document.body.style.overflow).toBe("hidden");
    navigation.pathname = "/data-input/journal";
    rerender(<App />);
    expect(document.body.style.overflow).toBe("");
    expect(screen.getByRole("button", { name: "Меню" })).toHaveAttribute("aria-expanded", "false");
  });

  it("restores scrolling on Escape and when returning to a desktop viewport", () => {
    resize(390);
    render(<App />);
    const toggle = screen.getByRole("button", { name: "Меню" });
    fireEvent.click(toggle);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(document.body.style.overflow).toBe("");
    fireEvent.click(toggle);
    act(() => resize(1366));
    expect(document.body.style.overflow).toBe("");
    act(() => resize(390));
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });
});
