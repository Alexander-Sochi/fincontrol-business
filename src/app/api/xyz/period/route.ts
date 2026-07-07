import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { COOKIE_NAMES } from "@/lib/cookieNames";
import { getReportBackendBaseUrl } from "@/lib/reportBackend";
import type { XyzInterval } from "@/types/xyz";

const INTERVALS: XyzInterval[] = ["Day", "Week", "Month"];

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const dateFrom = searchParams.get("dateFrom")?.trim();
  const dateTo = searchParams.get("dateTo")?.trim();
  const interval = searchParams.get("interval") as XyzInterval | null;

  if (!dateFrom || !dateTo || !interval || !INTERVALS.includes(interval)) {
    return NextResponse.json(
      { message: "Укажите корректные dateFrom, dateTo и interval." },
      { status: 400 },
    );
  }

  const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;
  if (!token) {
    return NextResponse.json({ message: "Не авторизован" }, { status: 401 });
  }

  try {
    const backendUrl = new URL("/finapi/Xyz/Period", getReportBackendBaseUrl());
    backendUrl.search = new URLSearchParams({ dateFrom, dateTo, interval }).toString();

    const response = await fetch(backendUrl, {
      method: "GET",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    });
    const body = await response.text();
    const contentType = response.headers.get("content-type") ?? "text/plain; charset=utf-8";

    return new Response(body, {
      status: response.status,
      headers: { "Content-Type": contentType },
    });
  } catch (error) {
    console.error("[API XYZ Period] Backend request failed:", error);
    return NextResponse.json(
      { message: "Сервис XYZ-отчёта временно недоступен." },
      { status: 500 },
    );
  }
}
