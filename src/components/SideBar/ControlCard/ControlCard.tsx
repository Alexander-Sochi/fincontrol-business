"use client";

import { type MouseEvent as ReactMouseEvent, useState } from "react";

import {
  PAGES_DATA_INPUT,
  PAGES_KNOWLEDGE,
  PAGES_REPORTS,
  PAGES_SETTINGS,
  Planning,
} from "@/data/pages";
import { filterLinksByTariff } from "@/lib/tariffAccess";
import { useStore } from "@/store/store";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  BookText,
  Calendar,
  ChevronRight,
  Clipboard,
  Cpu,
  type LucideIcon,
  Monitor,
  NotebookPen,
  Settings,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type MenuLink = {
  name: string;
  path: string;
};

type MenuItem = {
  value: string;
  name: string;
  icon: LucideIcon;
  links?: readonly MenuLink[];
};

type HoveredMenuState = {
  left: number;
  top: number;
  value: string;
} | null;

const MENU: readonly MenuItem[] = [
  { value: "desktop", name: "Рабочий стол", icon: Monitor },
  {
    value: "settings",
    name: "Настройки",
    icon: Settings,
    links: PAGES_SETTINGS,
  },
  {
    value: "data-input",
    name: "Операции",
    icon: NotebookPen,
    links: PAGES_DATA_INPUT,
  },
  {
    value: "planning",
    name: "Планирование",
    icon: Calendar,
    links: Planning,
  },
  {
    value: "reports",
    name: "Отчеты",
    icon: Clipboard,
    links: PAGES_REPORTS,
  },
  {
    value: "knowledge-base",
    name: "База знаний",
    icon: BookText,
    links: PAGES_KNOWLEDGE,
  },
  { value: "risk-signals", name: "Сигналы риска", icon: AlertTriangle },
  { value: "ai-financier", name: "ИИ-финансист", icon: Cpu },
] as const;

export default function ControlCard({
  isCollapsed,
  excludeItem,
  onlyItem,
}: {
  isCollapsed: boolean;
  excludeItem?: string;
  onlyItem?: string;
}) {
  const pathname = usePathname();
  const licenseTypeName = useStore(
    (state) => state.profileData?.LicenseTypeName ?? null,
  );
  const [hovered, setHovered] = useState<HoveredMenuState>(null);

  const itemsToRender = MENU.filter((item) => {
    if (onlyItem) {
      return item.value === onlyItem;
    }

    if (excludeItem) {
      return item.value !== excludeItem && item.value !== "knowledge-base";
    }

    return true;
  });

  return (
    <div className="relative flex flex-col gap-2">
      {itemsToRender.map((item) => {
        const Icon = item.icon;
        const links = item.links
          ? filterLinksByTariff(item.links, item.value, licenseTypeName)
          : [];
        const hasLinks = links.length > 0;
        const isActive = hasLinks
          ? links.some((link) => pathname === `/${item.value}/${link.path}`)
          : pathname === `/${item.value}`;

        const itemBaseClassName = `flex items-center rounded-lg py-2 text-sm transition ${
          isActive
            ? "bg-slate-700 text-white"
            : "text-slate-400 hover:bg-slate-800 hover:text-white"
        } ${isCollapsed ? "justify-center px-0" : "gap-2 px-3"}`;

        const openPopover = (
          event: ReactMouseEvent<HTMLDivElement>,
        ) => {
          if (!hasLinks) {
            return;
          }

          const rect = event.currentTarget.getBoundingClientRect();
          const estimatedPopoverHeight = links.length * 44 + 16;
          const maxTop = Math.max(
            12,
            window.innerHeight - estimatedPopoverHeight - 12,
          );

          setHovered({
            value: item.value,
            left: rect.right + 8,
            top: Math.min(Math.max(rect.top, 12), maxTop),
          });
        };

        return (
          <div
            key={item.value}
            className="relative"
            onMouseEnter={openPopover}
            onMouseLeave={() => hasLinks && setHovered(null)}
          >
            {hasLinks ? (
              <div
                className={`${itemBaseClassName} ${
                  isCollapsed ? "" : "justify-between"
                }`}
                title={isCollapsed ? item.name : undefined}
              >
                <div
                  className={`flex min-w-0 items-center ${
                    isCollapsed ? "justify-center" : "gap-2"
                  }`}
                >
                  <Icon className="size-5 shrink-0" />
                  {!isCollapsed ? (
                    <span className="min-w-0 truncate whitespace-nowrap text-sm">
                      {item.name}
                    </span>
                  ) : null}
                </div>
                {!isCollapsed ? (
                  <ChevronRight className="size-4 shrink-0 opacity-60" />
                ) : null}
              </div>
            ) : (
              <Link
                href={`/${item.value}`}
                className={itemBaseClassName}
                title={isCollapsed ? item.name : undefined}
              >
                <Icon className="size-5 shrink-0" />
                {!isCollapsed ? (
                  <span className="min-w-0 truncate whitespace-nowrap text-sm">
                    {item.name}
                  </span>
                ) : null}
              </Link>
            )}

            {hasLinks ? (
              <div className="mt-1 space-y-1 pl-11 lg:hidden">
                {links.map((link) => {
                  const active = pathname === `/${item.value}/${link.path}`;

                  return (
                    <Link
                      key={`${item.value}-${link.path}-mobile`}
                      href={`/${item.value}/${link.path}`}
                      className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${
                        active
                          ? "bg-blue-600 text-white"
                          : "text-slate-400 hover:bg-slate-800 hover:text-white"
                      }`}
                    >
                      <ChevronRight className="size-3 shrink-0 opacity-60" />
                      <span className="min-w-0 truncate">{link.name}</span>
                    </Link>
                  );
                })}
              </div>
            ) : null}

            {hasLinks ? (
              <AnimatePresence>
                {hovered?.value === item.value ? (
                  <motion.div
                    initial={{ opacity: 0, x: -10, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: -10, scale: 0.95 }}
                    transition={{ duration: 0.18 }}
                    className="fixed z-[999] hidden w-60 rounded-xl border border-slate-700 bg-slate-900/95 shadow-2xl backdrop-blur lg:block"
                    style={{
                      left: hovered.left,
                      top: hovered.top,
                      maxHeight: "calc(100vh - 24px)",
                    }}
                  >
                    <div className="max-h-[calc(100vh-24px)] overflow-y-auto p-2">
                      {links.map((link) => {
                        const active =
                          pathname === `/${item.value}/${link.path}`;

                        return (
                          <Link
                            key={link.path}
                            href={`/${item.value}/${link.path}`}
                            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${
                              active
                                ? "bg-blue-600 text-white"
                                : "text-slate-400 hover:bg-slate-700 hover:text-white"
                            }`}
                          >
                            <ChevronRight className="size-3 opacity-60" />
                            {link.name}
                          </Link>
                        );
                      })}
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
