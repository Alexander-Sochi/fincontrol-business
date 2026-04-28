import { NextRequest } from "next/server";

import { proxyWbGetDate } from "@/lib/reportsWbProxy";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ report: string }> },
) {
  const { report } = await params;
  return proxyWbGetDate(request, report);
}
