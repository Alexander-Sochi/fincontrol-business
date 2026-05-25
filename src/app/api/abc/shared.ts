import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { COOKIE_NAMES } from "@/lib/cookieNames";
import { getReportBackendBaseUrl } from "@/lib/reportBackend";
import type { ABCReportType } from "@/types/types";

const ERRORS = {
  missingDates:
    "\u041d\u0435 \u0443\u043a\u0430\u0437\u0430\u043d\u044b \u043e\u0431\u044f\u0437\u0430\u0442\u0435\u043b\u044c\u043d\u044b\u0435 \u043f\u0430\u0440\u0430\u043c\u0435\u0442\u0440\u044b dateFrom/dateTo",
  missingCompanyId:
    "\u041d\u0435 \u0443\u043a\u0430\u0437\u0430\u043d CompanyId \u0434\u043b\u044f \u043f\u0443\u0431\u043b\u0438\u0447\u043d\u043e\u0433\u043e ABC-\u0437\u0430\u043f\u0440\u043e\u0441\u0430",
  notAuthorized:
    "\u041d\u0435 \u0430\u0432\u0442\u043e\u0440\u0438\u0437\u043e\u0432\u0430\u043d",
  abcData:
    "\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043f\u043e\u043b\u0443\u0447\u0438\u0442\u044c \u0434\u0430\u043d\u043d\u044b\u0435 ABC",
  backendUrl: "Backend URL not defined",
  server:
    "\u0412\u043d\u0443\u0442\u0440\u0435\u043d\u043d\u044f\u044f \u043e\u0448\u0438\u0431\u043a\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u0430",
} as const;

const getRequiredHeader = (headers: Headers, name: string) =>
  headers.get(name)?.trim() ?? "";

const buildBackendUrl = (
  reportType: ABCReportType,
  req: Request,
  dateFrom: string,
  dateTo: string,
) => {
  const { searchParams } = new URL(req.url);
  const backendUrl = new URL(
    `/finapi/ABC/${reportType}`,
    getReportBackendBaseUrl(),
  );

  backendUrl.searchParams.set("dateFrom", dateFrom);
  backendUrl.searchParams.set("dateTo", dateTo);
  backendUrl.searchParams.set("tax", searchParams.get("tax") ?? "0");
  backendUrl.searchParams.set(
    "kpiManager",
    searchParams.get("kpiManager") ?? "0",
  );
  backendUrl.searchParams.set("view", searchParams.get("view") ?? "Default");

  return backendUrl;
};

export async function proxyABCReport(
  req: Request,
  reportType: ABCReportType,
  mode: "auto" | "public" = "auto",
) {
  try {
    const dateFrom = getRequiredHeader(req.headers, "dateFrom");
    const dateTo = getRequiredHeader(req.headers, "dateTo");

    if (!dateFrom || !dateTo) {
      return NextResponse.json({ error: ERRORS.missingDates }, { status: 400 });
    }

    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;
    const companyId = getRequiredHeader(req.headers, "CompanyId");
    const shouldUsePublicEndpoint = mode === "public" || !token;

    if (shouldUsePublicEndpoint && !companyId) {
      return NextResponse.json(
        {
          error:
            mode === "public" ? ERRORS.missingCompanyId : ERRORS.notAuthorized,
          details: ERRORS.missingCompanyId,
        },
        { status: mode === "public" ? 400 : 401 },
      );
    }

    const backendHeaders: HeadersInit = {
      dateFrom,
      dateTo,
      accept: "*/*",
    };

    if (shouldUsePublicEndpoint) {
      backendHeaders.CompanyId = companyId;
    } else {
      backendHeaders.Authorization = `Bearer ${token}`;
    }

    const backendUrl = buildBackendUrl(reportType, req, dateFrom, dateTo);
    const response = await fetch(backendUrl, {
      method: "GET",
      cache: "no-store",
      headers: backendHeaders,
    });

    if (!response.ok) {
      const text = await response.text();
      console.error(`[API ABC ${reportType}] Backend error:`, {
        status: response.status,
        url: backendUrl.toString(),
        dateFrom,
        dateTo,
        details: text,
      });

      return NextResponse.json(
        {
          error: ERRORS.abcData,
          details: text,
          backendStatus: response.status,
        },
        { status: response.status },
      );
    }

    return NextResponse.json(await response.json());
  } catch (error) {
    console.error(`[API ABC ${reportType}] Server error:`, error);
    return NextResponse.json({ error: ERRORS.server }, { status: 500 });
  }
}
