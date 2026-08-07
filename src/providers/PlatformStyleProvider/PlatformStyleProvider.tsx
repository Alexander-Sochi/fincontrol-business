"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { MINIMALIST_STYLE_STORAGE_KEY } from "@/lib/platformStyle";

type PlatformStyleContextValue = {
  isMinimalistStyle: boolean;
  setMinimalistStyle: (value: boolean) => void;
  toggleMinimalistStyle: () => void;
};

const PlatformStyleContext = createContext<PlatformStyleContextValue>({
  isMinimalistStyle: false,
  setMinimalistStyle: () => {},
  toggleMinimalistStyle: () => {},
});

const PLATFORM_STYLE_CHANGE_EVENT = "fincontrol-platform-style-change";

function readStoredMinimalistStyle() {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    return window.localStorage.getItem(MINIMALIST_STYLE_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function subscribeToPlatformStyle(callback: () => void) {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === MINIMALIST_STYLE_STORAGE_KEY) {
      callback();
    }
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(PLATFORM_STYLE_CHANGE_EVENT, callback);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(PLATFORM_STYLE_CHANGE_EVENT, callback);
  };
}

export function PlatformStyleProvider({ children }: { children: ReactNode }) {
  const isMinimalistStyle = useSyncExternalStore(
    subscribeToPlatformStyle,
    readStoredMinimalistStyle,
    () => false,
  );

  const setMinimalistStyle = useCallback((value: boolean) => {
    document.documentElement.classList.toggle("app-minimalist", value);

    try {
      window.localStorage.setItem(MINIMALIST_STYLE_STORAGE_KEY, String(value));
    } catch {
      // localStorage can be unavailable in private browsing modes.
    }

    window.dispatchEvent(new Event(PLATFORM_STYLE_CHANGE_EVENT));
  }, []);

  const toggleMinimalistStyle = useCallback(() => {
    setMinimalistStyle(!isMinimalistStyle);
  }, [isMinimalistStyle, setMinimalistStyle]);

  useEffect(() => {
    const storedMinimalistStyle = readStoredMinimalistStyle();

    document.documentElement.classList.toggle(
      "app-minimalist",
      isMinimalistStyle || storedMinimalistStyle,
    );
  }, [isMinimalistStyle]);

  const value = useMemo(
    () => ({
      isMinimalistStyle,
      setMinimalistStyle,
      toggleMinimalistStyle,
    }),
    [isMinimalistStyle, setMinimalistStyle, toggleMinimalistStyle],
  );

  return (
    <PlatformStyleContext.Provider value={value}>
      {children}
    </PlatformStyleContext.Provider>
  );
}

export function usePlatformStyle() {
  return useContext(PlatformStyleContext);
}
