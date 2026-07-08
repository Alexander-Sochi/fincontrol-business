"use client";

import "@/lib/fetchInterceptor";
import type { ReactNode } from "react";

export default function FetchInterceptorProvider({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
