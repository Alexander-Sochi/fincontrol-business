
import { cookies } from "next/headers";
import { COOKIE_NAMES } from '@/lib/cookieNames';
import { getReportBackendBaseUrl } from "@/lib/reportBackend";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ date: string[] }> }
) {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json(
        { error: "Не авторизован" },
        { status: 401 }
      );
    }

    const resolvedParams = await params;
    const [dateFrom, dateTo] = resolvedParams.date;

    if (!dateFrom || !dateTo) {
      return NextResponse.json(
        { error: "Даты не указаны" },
        { status: 400 }
      );
    }

    const headers = {
      'Authorization': `Bearer ${token}`,
      'startDate': dateFrom,
      'endDate': dateTo,
      'Content-Type': 'application/json'
    };

  const res = await fetch(`${getReportBackendBaseUrl()}/finapi/MountFinancialReportWB/GetDate`, {
      headers: headers
    });

    if (!res.ok) {
      console.error('Response error:', res.statusText);
      return NextResponse.json(
        { error: "Не удалось получить данные журнала операций" },
        { status: res.status }
      );
    }

    const data = await res.json();

    return NextResponse.json(data);
  } catch (error) {
    console.error("API transaction GetDate error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 }
    );
  }
} 
