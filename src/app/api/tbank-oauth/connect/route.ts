import { NextResponse } from "next/server";

import { proxyTBankOAuthRequest } from "../shared";

export async function GET() {
  try {
    return await proxyTBankOAuthRequest(
      "Connect",
      { method: "GET" },
      "Не удалось начать подключение Т-Банка",
    );
  } catch (error) {
    console.error("GET TBank OAuth connect error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 },
    );
  }
}
