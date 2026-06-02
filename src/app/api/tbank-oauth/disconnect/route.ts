import { NextResponse } from "next/server";

import { proxyTBankOAuthRequest } from "../shared";

export async function DELETE() {
  try {
    return await proxyTBankOAuthRequest(
      "Disconnect",
      { method: "DELETE" },
      "Не удалось отключить Т-Банк",
    );
  } catch (error) {
    console.error("DELETE TBank OAuth disconnect error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 },
    );
  }
}
