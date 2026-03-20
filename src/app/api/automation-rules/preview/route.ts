import { NextRequest } from "next/server";

import { proxyAutomationRulesRequest } from "../shared";

export async function POST(req: NextRequest) {
  const body = await req.json();

  return proxyAutomationRulesRequest(
    "/preview",
    {
      method: "POST",
      body: JSON.stringify(body),
    },
    "Не удалось получить preview правила.",
  );
}
