import { proxyAutomationRulesRequest } from "../shared";

export async function GET() {
  return proxyAutomationRulesRequest(
    "/constructor-data",
    { method: "GET" },
    "Не удалось получить данные конструктора правил.",
  );
}
