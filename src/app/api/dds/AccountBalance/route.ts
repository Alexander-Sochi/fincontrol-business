import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { COOKIE_NAMES } from '@/lib/cookieNames';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json(
        { error: "Не авторизован" },
        { status: 401 }
      );
    }

    const res = await fetch(`${process.env.URL_BACK}/finapi/AccountBalance/Get`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) {
      console.error('Response error:', res.statusText);
      return NextResponse.json(
        { error: "Не удалось получить данные остатков на счетах DDS" },
        { status: res.status }
      );
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("API DDS AccountBalance error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 }
    );
  }
}
