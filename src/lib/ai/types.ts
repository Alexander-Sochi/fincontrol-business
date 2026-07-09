import type { ProfitAndLossReportMethod } from "@/lib/profitAndLoss";
import type { ABCReportSource, ABCReportType } from "@/types/types";

export type AssistantMessageRole = "user" | "assistant";

export interface AssistantMessage {
  role: AssistantMessageRole;
  content: string;
}

export type AiReportType = "profit-and-loss" | "cash-flow" | "abc";
export type { ProfitAndLossReportMethod };
export type CashFlowViewMode = "monthly" | "quarterly";
export type { ABCReportType };
export type { ABCReportSource };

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

export interface ABCChatContextRequest {
  type: "abc";
  dateFrom: string;
  dateTo: string;
  source: ABCReportSource;
  reportType: ABCReportType;
  tax: string;
  kpiManager: string;
  isUnit: boolean;
}

export type AiChatContextRequest =
  | ProfitAndLossChatContextRequest
  | CashFlowChatContextRequest
  | ABCChatContextRequest;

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
