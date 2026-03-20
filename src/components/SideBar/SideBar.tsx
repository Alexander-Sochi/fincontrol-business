"use client";

import Tariff from "../Header/Tariff/Tariff";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { PanelRightCloseIcon, PanelRightOpenIcon, X } from "lucide-react";
import { Button } from "../ui/button";
import ControlCard from "./ControlCard/ControlCard";
import { useSideBar } from "@/providers/SideBarContext/SideBarContext";
import { useStore } from "@/store/store";

function useWindowSize() {
  const [size, setSize] = useState(0);

  useLayoutEffect(() => {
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
  const width = useWindowSize();
  const isMobileViewport = width > 0 ? width < 1024 : false;

  useEffect(() => {
    if (!width) return;

    if (width >= 1024 && !isOpen) {
      toggleSideBar();
    }
  }, [isOpen, toggleSideBar, width]);

  useEffect(() => {
    document.body.style.overflow = isOpen && isMobileViewport ? "hidden" : "auto";

    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isMobileViewport, isOpen]);

  const handleMenuAction = () => {
    if (isMobileViewport) {
      toggleSideBar();
      return;
    }

    toggleCollapsed();
  };

  const menuActionLabel = useMemo(() => {
    if (isMobileViewport) return "Свернуть меню";
    return isCollapsed ? "Развернуть меню" : "Свернуть меню";
  }, [isCollapsed, isMobileViewport]);

  const menuActionIcon = isMobileViewport ? (
    <X className="h-4 w-4" />
  ) : isCollapsed ? (
    <PanelRightOpenIcon className="h-4 w-4" />
  ) : (
    <PanelRightCloseIcon className="h-4 w-4" />
  );

  return (
    <>
      <aside
        className={`group fixed inset-y-0 left-0 z-30 flex flex-col gap-2  scrollbar-hide bg-gray-900 p-3 pt-5 text-white transition-all duration-300 ${
          isCollapsed && !isMobileViewport ? "w-20 group-hover:w-64" : "w-64"
        } ${isOpen ? "max-lg:translate-x-0" : "max-lg:-translate-x-full"} max-lg:w-[min(18rem,calc(100vw-1rem))] max-lg:rounded-r-[28px] max-lg:shadow-[0_30px_80px_-40px_rgba(15,23,42,0.75)]`}
      >
        <div
          className={
            isCollapsed && !isMobileViewport
              ? "mb-4 flex flex-col items-center gap-2"
              : "mb-10 flex items-start justify-between gap-2"
          }
        >
          <div
            className={`flex items-center gap-2 text-2xl font-semibold tracking-tight transition-all ${
              isCollapsed && !isMobileViewport ? "justify-center" : "ml-2"
            }`}
          >
            <span className="rounded-lg bg-indigo-800/50 px-2.5 py-1 text-lg font-medium text-indigo-300/90 shadow-sm">
              ФИН
            </span>
            <span
              className={`relative flex items-baseline whitespace-nowrap font-['Inter','system-ui',sans-serif] text-2xl font-medium tracking-wide transition-all ${
                isCollapsed && !isMobileViewport
                  ? "max-w-0 overflow-hidden opacity-0 group-hover:max-w-[12rem] group-hover:opacity-100"
                  : "max-w-[12rem] opacity-100"
              }`}
            >
              <span className="relative bg-gradient-to-r from-cyan-300 via-blue-300 to-indigo-300 bg-clip-text text-transparent">
                Тандем
                <span className="absolute -top-1.5 left-full ml-1 text-xs font-black tracking-wider text-purple-300/90 drop-shadow-[0_0_3px_rgba(168,85,247,0.6)]">
                  ИИ
                </span>
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleMenuAction}
              className="h-9 w-9 rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label={menuActionLabel}
            >
              {menuActionIcon}
            </Button>
          </div>
        </div>

        {profileData ? (
          <div className="flex-1 overflow-visible">
            <ControlCard isCollapsed={isCollapsed && !isMobileViewport} excludeItem="settings" />
          </div>
        ) : null}

        {profileData ? (
          <div className="mt-auto flex flex-col gap-2 px-2 pb-2">
            <div className="flex flex-col gap-2">
              <ControlCard
                isCollapsed={isCollapsed && !isMobileViewport}
                onlyItem="knowledge-base"
              />
              <ControlCard
                isCollapsed={isCollapsed && !isMobileViewport}
                onlyItem="settings"
              />
            </div>

            <Button
              type="button"
              variant="ghost"
              onClick={handleMenuAction}
              className={`mt-2 h-11 justify-start gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 px-4 text-slate-300 hover:bg-slate-800 hover:text-white ${
                isCollapsed && !isMobileViewport ? "lg:justify-center lg:px-0" : ""
              }`}
            >
              {menuActionIcon}
              {isCollapsed && !isMobileViewport ? null : <span>{menuActionLabel}</span>}
            </Button>

            <div
              className={`mt-2 border-t border-gray-700 ${
                isCollapsed && !isMobileViewport ? "py-2" : "py-4"
              }`}
            >
              <Tariff
                date={new Date(profileData.LicenseDateStop)}
                licenseTypeName={profileData.LicenseTypeName}
              />
            </div>
          </div>
        ) : null}
      </aside>

      {isOpen && isMobileViewport ? (
        <div
          className="fixed inset-0 z-20 bg-slate-900/35 backdrop-blur-[1px] lg:hidden"
          onClick={toggleSideBar}
        />
      ) : null}
    </>
  );
}