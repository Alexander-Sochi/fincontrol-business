import type { ProfitAndLossReportMethod } from "@/lib/profitAndLoss";

export type AssistantMessageRole = "user" | "assistant";

export interface AssistantMessage {
  role: AssistantMessageRole;
  content: string;
}

export type AiReportType = "profit-and-loss" | "cash-flow";
export type { ProfitAndLossReportMethod };
export type CashFlowViewMode = "monthly" | "quarterly";

export interface ProfitAndLossChatContextRequest {
  type: "profit-and-loss";
  dateFrom: string;
  dateTo: string;
  reportMethod: ProfitAndLossReportMethod;
}

export interface CashFlowChatContextRequest {
  type: "cash-flow";
  dateFrom: string;
  dateTo: string;
  viewMode: CashFlowViewMode;
}

export type AiChatContextRequest =
  | ProfitAndLossChatContextRequest
  | CashFlowChatContextRequest;

export interface AiChatRequestBody {
  messages: AssistantMessage[];
  context: AiChatContextRequest;
}

export interface PreparedAiContext {
  type: AiChatContextRequest["type"];
  title: string;
  periodLabel: string;
  data: Record<string, unknown>;
}

export interface AiChatResponse {
  reply: string;
  context: {
    type: PreparedAiContext["type"];
    title: string;
    periodLabel: string;
  };
}
