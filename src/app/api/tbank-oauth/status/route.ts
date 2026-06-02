import { NextResponse } from "next/server";

import { proxyTBankOAuthRequest } from "../shared";

export async function GET() {
  try {
    return await proxyTBankOAuthRequest(
      "Status",
      { method: "GET" },
      "Не удалось получить статус подключения Т-Банка",
    );
  } catch (error) {
    console.error("GET TBank OAuth status error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 },
    );
  }
}
