import { cookies } from "next/headers";
import { COOKIE_NAMES } from '@/lib/cookieNames';
import { getReportBackendBaseUrl } from "@/lib/reportBackend";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;
    if (!token) {
      return NextResponse.json(
        { error: "Не авторизован" },
        { status: 401 }
      );
    }

    const url = req.nextUrl;
    const dateFrom = url.searchParams.get("dateFrom");
    const dateTo = url.searchParams.get("dateTo");

    if (!dateFrom || !dateTo) {
      return NextResponse.json(
        { error: "Даты не указаны" },
        { status: 400 }
      );
    }

    const headers = {
      'Authorization': `Bearer ${token}`,
      'dateFrom': dateFrom,
      'dateTo': dateTo,
      'Content-Type': 'application/json'
    };

    const res = await fetch(`${getReportBackendBaseUrl()}/finapi/JournalPnL/GetAccuralMethodByDate`, {
      headers: headers
    });

    if (!res.ok) {
      console.error('Response error:', res.statusText);
      return NextResponse.json(
        { error: "Не удалось получить данные по ОПиУ" },
        { status: res.status }
      );
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("API incomeStatement GetDate error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 }
    );
  }
}
