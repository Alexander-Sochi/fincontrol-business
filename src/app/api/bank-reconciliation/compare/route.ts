import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { COOKIE_NAMES } from "@/lib/cookieNames";

export async function POST(request: NextRequest) {
  const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;
  if (!token) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const payload = await request.json().catch(() => null);
  if (!payload || typeof payload !== "object") {
    return NextResponse.json({ error: "Укажите банк и период сверки." }, { status: 400 });
  }

  const baseUrl = (process.env.URL_BACK ?? "https://core.fintandem.ru")
    .replace(/\/+$/, "").replace(/\/finapi$/, "");
  try {
    const response = await fetch(`${baseUrl}/finapi/BankReconciliation/compare`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
    const body = await response.json().catch(() => ({}));
    return NextResponse.json(body, { status: response.status });
  } catch (error) {
    console.error("Bank reconciliation request failed:", error);
    return NextResponse.json(
      { error: "Не удалось получить выписку из банка. Попробуйте позже." },
      { status: 502 },
    );
  }
}
