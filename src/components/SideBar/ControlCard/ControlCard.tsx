"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  BookText,
  Calendar,
  ChevronRight,
  Clipboard,
  Cpu,
  LucideIcon,
  Monitor,
  NotebookPen,
  Settings,
} from "lucide-react";
import { usePathname } from "next/navigation";
import {
  PAGES_DATA_INPUT,
  PAGES_KNOWLEDGE,
  PAGES_REPORTS,
  PAGES_SETTINGS,
  Planning,
} from "@/data/pages";
import { useState } from "react";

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
  { value: "planning", name: "Планирование", icon: Calendar, links: Planning },
  { value: "reports", name: "Отчеты", icon: Clipboard, links: PAGES_REPORTS },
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
  const [hovered, setHovered] = useState<string | null>(null);

  const itemsToRender = MENU.filter((item) => {
    if (onlyItem) return item.value === onlyItem;
    if (excludeItem) {
      return item.value !== excludeItem && item.value !== "knowledge-base";
    }
    return true;
  });

  const labelClassName = isCollapsed
    ? "max-w-0 overflow-hidden opacity-0 transition-all group-hover:max-w-[12rem] group-hover:opacity-100"
    : "max-w-[12rem] opacity-100 transition-all";

  return (
    <div className="relative flex flex-col gap-2">
      {itemsToRender.map((item) => {
        const Icon = item.icon;
        const links = item.links ?? [];
        const hasLinks = links.length > 0;
        const isActive = hasLinks
          ? links.some((link) => pathname === `/${item.value}/${link.path}`)
          : pathname === `/${item.value}`;

        return (
          <div
            key={item.value}
            className="relative"
            onMouseEnter={() => hasLinks && setHovered(item.value)}
            onMouseLeave={() => hasLinks && setHovered(null)}
          >
            {hasLinks ? (
              <div
                className={`flex items-center justify-between rounded-lg px-3 py-2 transition-all ${
                  isActive
                    ? "bg-slate-700 text-white"
                    : "cursor-default text-slate-400 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <Icon className="size-5 shrink-0" />
                  <span className={`text-sm ${labelClassName}`}>
                    {item.name}
                  </span>
                </div>
                {!isCollapsed ? (
                  <ChevronRight className="size-4 shrink-0 opacity-60" />
                ) : null}
              </div>
            ) : (
              <Link
                href={`/${item.value}`}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${
                  isActive
                    ? "bg-slate-700 text-white"
                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className="size-5 shrink-0" />
                <span className={labelClassName}>{item.name}</span>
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
                {hovered === item.value ? (
                  <motion.div
                    initial={{ opacity: 0, x: -10, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: -10, scale: 0.95 }}
                    transition={{ duration: 0.18 }}
                    className={`absolute left-full top-0 z-[999] ml-2 hidden w-60 rounded-xl border border-slate-700 bg-slate-900/95 shadow-2xl backdrop-blur lg:block ${
                      item.value === "settings"
                        ? "origin-bottom-left"
                        : "origin-top-left"
                    }`}
                  >
                    <div className="p-2">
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
