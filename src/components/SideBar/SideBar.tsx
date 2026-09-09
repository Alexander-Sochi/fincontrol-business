"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";

import FinTandemLogo from "@/app/login/FinTandemLogo";
import { isPublicShellPath } from "@/lib/publicRoutes";
import { useSideBar } from "@/providers/SideBarContext/SideBarContext";
import { useStore } from "@/store/store";
import { PanelRightCloseIcon, PanelRightOpenIcon, X } from "lucide-react";

import Tariff from "../Header/Tariff/Tariff";
import { Button } from "../ui/button";
import ControlCard from "./ControlCard/ControlCard";

function useWindowSize() {
  const [size, setSize] = useState(0);

  useEffect(() => {
    function updateSize() {
      setSize(window.innerWidth);
    }

    window.addEventListener("resize", updateSize);
    updateSize();

    return () => window.removeEventListener("resize", updateSize);
  }, []);

  return size;
}

export default function SideBar() {
  const { isOpen, toggleSideBar, isCollapsed, toggleCollapsed } = useSideBar();
  const profileData = useStore((state) => state.profileData);
  const pathName = usePathname();
  const width = useWindowSize();
  const isPublicShell = isPublicShellPath(pathName);
  const isMobileViewport = width > 0 ? width < 1200 : false;
  const isDesktopCollapsed = isCollapsed && !isMobileViewport;

  useEffect(() => {
    // Desktop visibility is controlled by CSS. Keep the drawer closed when
    // navigating or crossing the desktop breakpoint (including rotation).
    toggleSideBar(false);
  }, [pathName, isMobileViewport, toggleSideBar]);

  useEffect(() => {
    if (isPublicShell) {
      return;
    }

    if (!isOpen || !isMobileViewport) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") toggleSideBar(false);
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMobileViewport, isOpen, isPublicShell, toggleSideBar]);

  const handleMenuAction = () => {
    if (isMobileViewport) {
      toggleSideBar();
      return;
    }

    toggleCollapsed();
  };

  const menuActionLabel = useMemo(() => {
    if (isMobileViewport) {
      return "Свернуть меню";
    }

    return isCollapsed ? "Развернуть меню" : "Свернуть меню";
  }, [isCollapsed, isMobileViewport]);

  const menuActionIcon = isMobileViewport ? (
    <X className="h-4 w-4" />
  ) : isCollapsed ? (
    <PanelRightOpenIcon className="h-4 w-4" />
  ) : (
    <PanelRightCloseIcon className="h-4 w-4" />
  );

  if (isPublicShell) {
    return null;
  }

  return (
    <>
      <aside
        aria-label="Главное меню"
        className={`fixed inset-y-0 left-0 z-[70] flex w-sideBarWidth flex-col gap-1.5 overflow-y-auto overflow-x-hidden bg-gray-900 p-2 pt-3.5 text-white transition-all duration-300 scrollbar-hide min-[1200px]:z-30 ${
          isDesktopCollapsed
            ? "min-[1200px]:w-sideBarWidthCollapsed"
            : "min-[1200px]:w-sideBarWidth"
        } ${
          isOpen
            ? "max-[1199px]:translate-x-0"
            : "max-[1199px]:invisible max-[1199px]:-translate-x-full"
        } max-[1199px]:w-[min(17rem,calc(100vw-1rem))] max-[1199px]:rounded-r-[24px] max-[1199px]:shadow-[0_30px_80px_-40px_rgba(15,23,42,0.75)]`}
      >
        <div
          className={
            isDesktopCollapsed
              ? "mb-3 flex flex-col items-center gap-2"
              : "mb-6 flex items-start justify-between gap-2"
          }
        >
          <div
            className={`flex items-center gap-2 text-xl font-semibold tracking-tight transition-all ${
              isDesktopCollapsed ? "justify-center" : "ml-2"
            }`}
          >
            <FinTandemLogo
              showTagline={false}
              className="shrink-0"
              markClassName="!mb-0 !w-11 md:!w-11"
            />
            {!isDesktopCollapsed ? (
              <span className="relative flex max-w-[12rem] items-baseline whitespace-nowrap font-['Inter','system-ui',sans-serif] text-xl font-medium tracking-wide opacity-100 transition-all">
                <span className="relative bg-gradient-to-r from-cyan-300 via-blue-300 to-indigo-300 bg-clip-text text-transparent">
                  Тандем
                  <span className="absolute -top-1.5 left-full ml-1 text-xs font-black tracking-wider text-purple-300/90 drop-shadow-[0_0_3px_rgba(168,85,247,0.6)]">
                    ИИ
                  </span>
                </span>
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleMenuAction}
              className="h-8 w-8 rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label={menuActionLabel}
            >
              {menuActionIcon}
            </Button>
          </div>
        </div>

        {profileData ? (
          <div className="flex-1 overflow-visible">
            <ControlCard
              isCollapsed={isDesktopCollapsed}
              excludeItem="settings"
            />
          </div>
        ) : null}

        {profileData ? (
          <div className="mt-auto flex flex-col gap-2 px-2 pb-2">
            <div className="flex flex-col gap-2">
              <ControlCard
                isCollapsed={isDesktopCollapsed}
                onlyItem="knowledge-base"
              />
              <ControlCard
                isCollapsed={isDesktopCollapsed}
                onlyItem="settings"
              />
            </div>

            <Button
              type="button"
              variant="ghost"
              onClick={handleMenuAction}
              className={`mt-2 h-10 justify-start gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 px-3.5 text-sm text-slate-300 hover:bg-slate-800 hover:text-white ${
                isDesktopCollapsed ? "lg:justify-center lg:px-0" : ""
              }`}
            >
              {menuActionIcon}
              {isDesktopCollapsed ? null : <span>{menuActionLabel}</span>}
            </Button>

            {!isDesktopCollapsed ? (
              <div className="mt-2 border-t border-gray-700 py-4">
                <Tariff
                  date={new Date(profileData.LicenseDateStop)}
                  licenseTypeName={profileData.LicenseTypeName}
                />
              </div>
            ) : null}
          </div>
        ) : null}
      </aside>

      {isOpen && isMobileViewport ? (
        <div
          className="fixed inset-0 z-[60] bg-slate-900/35 backdrop-blur-[1px] min-[1200px]:hidden"
          onClick={() => toggleSideBar(false)}
        />
      ) : null}
    </>
  );
}
