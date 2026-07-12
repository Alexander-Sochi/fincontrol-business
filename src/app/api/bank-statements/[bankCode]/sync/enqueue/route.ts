import { NextResponse } from "next/server";

import { proxyBankStatementSyncEnqueueRequest } from "../../../../bank-oauth/shared";

type RouteParams = {
  params: Promise<{
    bankCode: string;
  }>;
};

export async function POST(_req: Request, { params }: RouteParams) {
  const { bankCode } = await params;

  try {
    return await proxyBankStatementSyncEnqueueRequest(bankCode);
  } catch (error) {
    console.error("POST bank statement sync enqueue error:", error);
    return NextResponse.json(
      {
        error:
          "Не удалось повторить загрузку выписок. Попробуйте позже.",
      },
      { status: 500 },
    );
  }
}
