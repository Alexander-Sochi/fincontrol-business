import { NextResponse } from "next/server";

import { proxyBankStatementSyncStatusRequest } from "../../../bank-oauth/shared";

export async function GET(req: Request) {
  const bankCode = new URL(req.url).searchParams.get("bankCode");

  if (!bankCode) {
    return NextResponse.json(
      { error: "Укажите банк для проверки статуса загрузки выписок." },
      { status: 400 },
    );
  }

  try {
    return await proxyBankStatementSyncStatusRequest(bankCode);
  } catch (error) {
    console.error("GET bank statement sync status error:", error);
    return NextResponse.json(
      {
        error:
          "Не удалось получить статус загрузки выписок. Попробуйте позже.",
      },
      { status: 500 },
    );
  }
}
