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
      className={`${isCollapsed ? "lg:w-mainWidthCollapsed" : "lg:w-mainWidth"} w-full min-w-0 max-w-full px-3 py-3 sm:px-4 sm:py-4 xl:px-5 xl:py-6 lg:ml-auto`}
    >
      {children}
    </div>
  );
}
