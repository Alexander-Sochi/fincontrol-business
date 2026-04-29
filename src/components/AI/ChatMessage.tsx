"use client";

import { Fragment } from "react";
import { Bot, User2 } from "lucide-react";

import { cn } from "@/lib/utils";

type MessageBlock =
  | {
      type: "paragraph";
      lines: string[];
    }
  | {
      type: "ordered-list" | "unordered-list";
      items: string[];
    };

const ORDERED_LIST_PATTERN = /^\d+\.\s+(.*)$/;
const UNORDERED_LIST_PATTERN = /^[-*]\s+(.*)$/;
const BOLD_PATTERN = /(\*\*.+?\*\*|__.+?__)/g;
const LOADING_MESSAGE =
  "\u0410\u043d\u0430\u043b\u0438\u0437\u0438\u0440\u0443\u044e \u043e\u0442\u0447\u0435\u0442 \u0438 \u0441\u043e\u0431\u0438\u0440\u0430\u044e \u043e\u0442\u0432\u0435\u0442...";

function parseMessageBlocks(content: string): MessageBlock[] {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: MessageBlock[] = [];
  let paragraphLines: string[] = [];
  let activeList: Extract<MessageBlock, { type: "ordered-list" | "unordered-list" }> | null =
    null;

  const flushParagraph = () => {
    if (!paragraphLines.length) {
      return;
    }

    blocks.push({
      type: "paragraph",
      lines: paragraphLines,
    });
    paragraphLines = [];
  };

  const flushList = () => {
    if (!activeList) {
      return;
    }

    blocks.push(activeList);
    activeList = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }

    const orderedMatch = line.match(ORDERED_LIST_PATTERN);
    const unorderedMatch = line.match(UNORDERED_LIST_PATTERN);

    if (orderedMatch || unorderedMatch) {
      flushParagraph();

      const type = orderedMatch ? "ordered-list" : "unordered-list";
      const item = (orderedMatch ?? unorderedMatch)?.[1]?.trim() ?? "";

      if (!activeList || activeList.type !== type) {
        flushList();
        activeList = {
          type,
          items: [],
        };
      }

      activeList.items.push(item);
      continue;
    }

    if (activeList) {
      const lastItemIndex = activeList.items.length - 1;

      if (lastItemIndex >= 0) {
        activeList.items[lastItemIndex] = `${activeList.items[lastItemIndex]} ${line}`.trim();
        continue;
      }
    }

    paragraphLines.push(rawLine);
  }

  flushParagraph();
  flushList();

  return blocks;
}

function renderInlineContent(text: string, keyPrefix: string) {
  return text.split(BOLD_PATTERN).map((part, index) => {
    if (!part) {
      return null;
    }

    const isBold =
      (part.startsWith("**") && part.endsWith("**")) ||
      (part.startsWith("__") && part.endsWith("__"));

    if (!isBold) {
      return <Fragment key={`${keyPrefix}-${index}`}>{part}</Fragment>;
    }

    return (
      <strong key={`${keyPrefix}-${index}`} className="font-semibold text-slate-900">
        {part.slice(2, -2)}
      </strong>
    );
  });
}

function renderAssistantContent(content: string) {
  const blocks = parseMessageBlocks(content);

  return blocks.map((block, blockIndex) => {
    if (block.type === "paragraph") {
      return (
        <p key={`paragraph-${blockIndex}`}>
          {block.lines.map((line, lineIndex) => (
            <Fragment key={`paragraph-${blockIndex}-line-${lineIndex}`}>
              {lineIndex > 0 ? <br /> : null}
              {renderInlineContent(line, `paragraph-${blockIndex}-line-${lineIndex}`)}
            </Fragment>
          ))}
        </p>
      );
    }

    const ListTag = block.type === "ordered-list" ? "ol" : "ul";

    return (
      <ListTag
        key={`${block.type}-${blockIndex}`}
        className={cn(
          "space-y-2 pl-5 marker:font-semibold marker:text-slate-400",
          block.type === "ordered-list" ? "list-decimal" : "list-disc",
        )}
      >
        {block.items.map((item, itemIndex) => (
          <li key={`${block.type}-${blockIndex}-item-${itemIndex}`}>
            {renderInlineContent(item, `${block.type}-${blockIndex}-item-${itemIndex}`)}
          </li>
        ))}
      </ListTag>
    );
  });
}

export default function ChatMessage({
  role,
  content,
  loading = false,
}: {
  role: "user" | "assistant";
  content: string;
  loading?: boolean;
}) {
  const isAssistant = role === "assistant";

  return (
    <div className={cn("flex w-full", isAssistant ? "justify-start" : "justify-end")}>
      <div
        className={cn(
          "flex w-full max-w-3xl items-start gap-2.5 sm:gap-3",
          isAssistant
            ? "pr-5 sm:pr-10 md:pr-16"
            : "flex-row-reverse pl-5 sm:pl-10 md:pl-16",
        )}
      >
        <div
          className={cn(
            "mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border shadow-sm sm:h-9 sm:w-9 sm:rounded-2xl",
            isAssistant
              ? "border-blue-100 bg-blue-50 text-blue-700"
              : "border-slate-800 bg-slate-900 text-white",
          )}
        >
          {isAssistant ? <Bot className="h-4 w-4" /> : <User2 className="h-4 w-4" />}
        </div>

        <div
          className={cn(
            "min-w-0 max-w-full break-words rounded-[20px] border px-3.5 py-3 text-[13px] leading-6 shadow-sm sm:rounded-[22px] sm:px-4 sm:text-sm",
            isAssistant ? "space-y-3" : "whitespace-pre-wrap",
            isAssistant
              ? "border-slate-200 bg-white text-slate-700"
              : "border-slate-900 bg-slate-900 text-slate-50",
          )}
        >
          {loading
            ? LOADING_MESSAGE
            : isAssistant
              ? renderAssistantContent(content)
              : content}
        </div>
      </div>
    </div>
  );
}
