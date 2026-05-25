import { NextResponse } from "next/server";

import { proxyABCReport } from "../../shared";
import type { ABCReportType } from "@/types/types";

const ABC_REPORT_TYPES: ABCReportType[] = ["Article", "Barcode", "ProductType"];

const isABCReportType = (value: string): value is ABCReportType =>
  ABC_REPORT_TYPES.includes(value as ABCReportType);

export async function GET(
  req: Request,
  { params }: { params: Promise<{ reportType: string }> },
) {
  const { reportType } = await params;

  if (!isABCReportType(reportType)) {
    return NextResponse.json(
      { error: "Unknown ABC report type" },
      { status: 404 },
    );
  }

  return proxyABCReport(req, reportType, "public");
}
