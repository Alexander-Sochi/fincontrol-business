import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAMES } from '@/lib/cookieNames';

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

    const accountId = req.nextUrl.searchParams.get("accountId");
    const month = req.nextUrl.searchParams.get("month");
    const query = new URLSearchParams({ dateTo: dateFrom, dateEnd: dateTo });
    if (accountId) query.set("accountId", accountId);
    if (month) query.set("month", month);

    const headers = {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };


    const res = await fetch(`${process.env.URL_BACK}/finapi/DDS/GetDate?${query}`, {
      headers: headers,
      cache: "no-store",
    });

    if (!res.ok) {
      console.error('Response error:', res.statusText);
      return NextResponse.json(
        { error: "Не удалось получить данные DDS" },
        { status: res.status }
      );
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("API DDS GetDate error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 }
    );
  }
}
