import { NextRequest } from "next/server";

import { proxyAutomationRulesRequest } from "../../shared";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const body = await req.json();
  const { id } = await params;

  return proxyAutomationRulesRequest(
    `/update/${id}`,
    {
      method: "PUT",
      body: JSON.stringify(body),
    },
    "Не удалось обновить правило автоматизации.",
  );
}
