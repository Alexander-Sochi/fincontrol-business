"use client";

import { usePathname } from "next/navigation";

import { isPublicShellPath } from "@/lib/publicRoutes";
import { useSideBar } from "@/providers/SideBarContext/SideBarContext";

export default function MainContainer({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isCollapsed } = useSideBar();
  const pathName = usePathname();
  const isPublicShell = isPublicShellPath(pathName);
  const shellClassName = isPublicShell
    ? "w-full min-w-0 max-w-full px-2 py-2 sm:px-3 sm:py-3"
    : `${isCollapsed ? "min-[1200px]:w-mainWidthCollapsed" : "min-[1200px]:w-mainWidth"} w-full min-w-0 max-w-full px-2 py-2 sm:px-3 sm:py-3 min-[1200px]:ml-auto min-[1200px]:px-2 min-[1200px]:py-2.5 min-[1366px]:px-2.5 min-[1366px]:py-3 min-[1450px]:px-5 min-[1450px]:py-5`;

  return (
    <div className={`app-main-container ${shellClassName}`}>
      <div className="mx-auto flex w-full min-w-0 max-w-[var(--app-shell-max-width)] flex-col gap-2.5 min-[1366px]:gap-3 min-[1450px]:gap-4">
        {children}
      </div>
    </div>
  );
}
