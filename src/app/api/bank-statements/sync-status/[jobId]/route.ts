import { NextResponse } from "next/server";

import { proxyBankStatementSyncStatusByJobRequest } from "../../../bank-oauth/shared";

type RouteParams = {
  params: Promise<{
    jobId: string;
  }>;
};

export async function GET(_req: Request, { params }: RouteParams) {
  const { jobId: jobIdParam } = await params;
  const jobId = Number(jobIdParam);

  if (!Number.isInteger(jobId) || jobId <= 0) {
    return NextResponse.json(
      { error: "Некорректный идентификатор загрузки выписок." },
      { status: 400 },
    );
  }

  try {
    return await proxyBankStatementSyncStatusByJobRequest(jobId);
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
