import { cookies } from "next/headers";
import { COOKIE_NAMES } from '@/lib/cookieNames';
import { NextRequest, NextResponse } from "next/server";

function toDateOnly(value: string) {
  // если пришёл ISO — обрезаем время
  return value.includes("T") ? value.split("T")[0] : value;
}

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
    const [rawDateFrom, rawDateTo] = resolvedParams.date;

    if (!rawDateFrom || !rawDateTo) {
      return NextResponse.json(
        { error: "Даты не указаны" },
        { status: 400 }
      );
    }

    const dateFrom = toDateOnly(rawDateFrom);
    const dateTo = toDateOnly(rawDateTo);
 
    const res = await fetch(
      `${process.env.URL_BACK}/finapi/TransactionLog/GetDate`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          dateFrom,
          dateTo,
          "Content-Type": "application/json"
        }
      }
    );

    if (!res.ok) {
      console.error("Response error:", res.statusText);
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
