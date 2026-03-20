import { NextRequest } from "next/server";

import { proxyAutomationRulesRequest } from "../shared";

export async function POST(req: NextRequest) {
  const body = await req.json();

  return proxyAutomationRulesRequest(
    "/create",
    {
      method: "POST",
      body: JSON.stringify(body),
    },
    "Не удалось создать правило автоматизации.",
  );
}
