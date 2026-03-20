import { cookies } from "next/headers";
import { COOKIE_NAMES } from "@/lib/cookieNames";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
    }

    const body = await req.json();

    const res = await fetch(
      `${process.env.URL_BACK}/finapi/PaymentCalendar/CreatePayment`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      },
    );

    const contentType = res.headers.get("content-type") || "";
    let responseBody: unknown;
    try {
      if (contentType.includes("application/json")) {
        responseBody = await res.json();
      } else {
        responseBody = await res.text();
      }
    } catch (e) {
      responseBody = `Ошибка парсинга тела: ${(e as Error).message}`;
    }

    if (!res.ok) {
      // Можно вернуть тело ошибки клиенту (будьте осторожны с чувствительными данными)
      return NextResponse.json(
        { error: "Не удалось создать новую операцию", details: responseBody },
        { status: res.status },
      );
    }

    return NextResponse.json({ success: true, data: responseBody });
  } catch (error) {
    console.error("API transaction POST error", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 },
    );
  }
}
