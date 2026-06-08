"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

const SideBarContext = createContext<{
  isOpen: boolean;
  toggleSideBar: (value?: boolean) => void;
  isCollapsed: boolean;
  toggleCollapsed: (value?: boolean) => void;
}>({
  isOpen: false,
  toggleSideBar: () => {},
  isCollapsed: false,
  toggleCollapsed: () => {},
});

export function SideBarProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const toggleSideBar = useCallback((value?: boolean) => {
    if (typeof value === "boolean") {
      setIsOpen(value);
      return;
    }

    setIsOpen((prev) => !prev);
  }, []);

  const toggleCollapsed = useCallback((value?: boolean) => {
    if (typeof value === "boolean") {
      setIsCollapsed(value);
      return;
    }

    setIsCollapsed((prev) => !prev);
  }, []);

  const value = useMemo(
    () => ({ isOpen, toggleSideBar, isCollapsed, toggleCollapsed }),
    [isCollapsed, isOpen, toggleCollapsed, toggleSideBar],
  );

  return (
    <SideBarContext.Provider value={value}>{children}</SideBarContext.Provider>
  );
}

export function useSideBar() {
  return useContext(SideBarContext);
}
