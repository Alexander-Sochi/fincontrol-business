import { cookies } from "next/headers";
import { COOKIE_NAMES } from "@/lib/cookieNames";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json(
        { error: "Не авторизован" },
        { status: 401 }
      );
    }

    const res = await fetch(
      `${process.env.URL_BACK}/finapi/AccountBalance/GetCurrent`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      }
    );

    // читаем как текст
    const text = await res.text();
    // если пустой ответ
    if (!text) {
      return NextResponse.json(
        { error: "Пустой ответ от backend" },
        { status: 500 }
      );
    }

    // парсим JSON безопасно
    const data = JSON.parse(text);

    if (!res.ok) {
      return NextResponse.json(
        { error: data?.error ?? "Ошибка backend" },
        { status: res.status }
      );
    }

    return NextResponse.json(data);

  } catch (error) {
    console.error("API current balance error:", error);

    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 }
    );
  }
}