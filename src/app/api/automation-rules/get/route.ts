import { proxyAutomationRulesRequest } from "../shared";

export async function GET() {
  return proxyAutomationRulesRequest(
    "/get",
    { method: "GET" },
    "Не удалось получить правила автоматизации.",
  );
}
