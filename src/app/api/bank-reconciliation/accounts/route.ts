import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { COOKIE_NAMES } from "@/lib/cookieNames";

export async function GET(request: NextRequest) {
  const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;
  if (!token) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const bankCode = request.nextUrl.searchParams.get("bankCode") ?? "";
  if (!bankCode) {
    return NextResponse.json({ error: "Выберите банк." }, { status: 400 });
  }

  const baseUrl = (process.env.URL_BACK ?? "https://core.fintandem.ru")
    .replace(/\/+$/, "").replace(/\/finapi$/, "");
  try {
    const response = await fetch(
      baseUrl + "/finapi/BankReconciliation/accounts?bankCode=" + encodeURIComponent(bankCode),
      {
        headers: { Authorization: "Bearer " + token },
        cache: "no-store",
      },
    );
    const body = await response.json().catch(() => ({}));
    return NextResponse.json(body, { status: response.status });
  } catch (error) {
    console.error("Bank reconciliation accounts request failed:", error);
    return NextResponse.json(
      { error: "Не удалось получить список счетов из банка." },
      { status: 502 },
    );
  }
}
