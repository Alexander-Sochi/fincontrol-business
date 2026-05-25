import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { COOKIE_NAMES } from "@/lib/cookieNames";
import { getReportBackendBaseUrl } from "@/lib/reportBackend";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ date: string[] }> },
) {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
    }

    const resolvedParams = await params;
    const [dateFrom, dateTo] = resolvedParams.date;

    if (!dateFrom || !dateTo) {
      return NextResponse.json({ error: "Даты не указаны" }, { status: 400 });
    }

    const backendBaseUrl = getReportBackendBaseUrl();

    const response = await fetch(
      `${backendBaseUrl}/finapi/IncomeStatement/GetDate?dateFrom=${dateFrom}&dateTo=${dateTo}`,
      {
        cache: "no-store",
        headers: {
          Authorization: `Bearer ${token}`,
          dateFrom,
          dateTo,
          "Content-Type": "application/json",
        },
      },
    );

    if (!response.ok) {
      console.error("Response error:", response.statusText);

      return NextResponse.json(
        { error: "Не удалось получить данные по ОПиУ" },
        { status: response.status },
      );
    }

    return NextResponse.json(await response.json());
  } catch (error) {
    console.error("API incomeStatement GetDate error:", error);

    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 },
    );
  }
}
