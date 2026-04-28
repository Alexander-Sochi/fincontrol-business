"use client";

import { useSideBar } from "@/providers/SideBarContext/SideBarContext";

export default function MainContainer({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isCollapsed } = useSideBar();

  return (
    <div
      className={`${isCollapsed ? "min-[1200px]:w-mainWidthCollapsed" : "min-[1200px]:w-mainWidth"} w-full min-w-0 max-w-full px-2.5 py-2.5 sm:px-3.5 sm:py-3.5 lg:px-4 lg:py-4 min-[1200px]:ml-auto min-[1440px]:px-5 min-[1440px]:py-5`}
    >
      <div className="mx-auto flex w-full min-w-0 max-w-[var(--app-shell-max-width)] flex-col gap-3 min-[1366px]:gap-4">
        {children}
      </div>
    </div>
  );
}
