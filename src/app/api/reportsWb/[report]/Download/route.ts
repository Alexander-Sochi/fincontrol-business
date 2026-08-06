import { NextRequest } from "next/server";

import { proxyWbDownload } from "@/lib/reportsWbProxy";

type RouteContext = {
  params: Promise<{
    report: string;
  }>;
};

export async function GET(request: NextRequest, context: RouteContext) {
  const { report } = await context.params;
  return proxyWbDownload(request, report);
}
