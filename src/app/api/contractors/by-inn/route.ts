import { cookies } from "next/headers";
import { COOKIE_NAMES } from "@/lib/cookieNames";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json(
        { error: "Не авторизован" },
        { status: 401 }
      );
    }

    const inn = req.headers.get("inn");

    if (!inn) {
      return NextResponse.json(
        { error: "Параметр inn обязателен" },
        { status: 400 }
      );
    }

    const res = await fetch(`${process.env.URL_BACK}/finapi/Contractors/PostByInn`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        accept: "*/*",
        inn,
      },
    });

    const text = await res.text();

    if (!res.ok) {
      return NextResponse.json(
        {
          error: "Не удалось создать контрагента по ИНН",
          details: text,
        },
        { status: res.status }
      );
    }

    return NextResponse.json(
      text ? JSON.parse(text) : { message: "Контрагент успешно создан по ИНН" }
    );
  } catch (error) {
    console.error("API contractors by INN error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 }
    );
  }
}