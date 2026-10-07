import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { COOKIE_NAMES } from "@/lib/cookieNames";

export async function GET() {
  const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;
  if (!token) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const baseUrl = (process.env.URL_BACK ?? "https://core.fintandem.ru")
    .replace(/\/+$/, "").replace(/\/finapi$/, "");
  try {
    const response = await fetch(`${baseUrl}/finapi/BankReconciliation/banks`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    const body = await response.json().catch(() => ({}));
    return NextResponse.json(body, { status: response.status });
  } catch (error) {
    console.error("Bank reconciliation banks request failed:", error);
    return NextResponse.json(
      { error: "Не удалось проверить подключения банков." },
      { status: 502 },
    );
  }
}
