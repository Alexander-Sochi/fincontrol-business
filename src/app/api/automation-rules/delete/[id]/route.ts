import { proxyAutomationRulesRequest } from "../../shared";

export async function DELETE(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  return proxyAutomationRulesRequest(
    `/delete/${id}`,
    { method: "DELETE" },
    "Не удалось удалить правило автоматизации.",
  );
}
