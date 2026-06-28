"use client";

import { Fragment } from "react";
import { Bot, CircleAlert, Lightbulb, User2 } from "lucide-react";

import { cn } from "@/lib/utils";

type MessageBlock =
  | {
      type: "heading";
      level: 2 | 3;
      text: string;
    }
  | {
      type: "paragraph";
      lines: string[];
    }
  | {
      type: "ordered-list" | "unordered-list";
      items: string[];
    }
  | {
      type: "table";
      headers: string[];
      rows: string[][];
    }
  | {
      type: "divider";
    };

const HEADING_PATTERN = /^(#{2,4})\s+(.+)$/;
const STANDALONE_SECTION_PATTERN =
  /^(?:\*\*)?([^*|`#][^|`#]{1,80}?)(?:\*\*)?:$/;
const ORDERED_LIST_PATTERN = /^\d+[.)]\s+(.*)$/;
const UNORDERED_LIST_PATTERN = /^[-*•]\s+(.*)$/;
const INLINE_PATTERN = /(\*\*[^*]+?\*\*|__[^_]+?__|`[^`]+?`)/g;
const CALLOUT_PATTERN =
  /^(?:⚠️?\s*)?(рекомендац|гипотез|важно|ограничен|не хватает|проверь|риск)/i;
const LOADING_MESSAGE =
  "\u0410\u043d\u0430\u043b\u0438\u0437\u0438\u0440\u0443\u044e \u043e\u0442\u0447\u0435\u0442 \u0438 \u0441\u043e\u0431\u0438\u0440\u0430\u044e \u043e\u0442\u0432\u0435\u0442...";

function splitTableRow(line: string) {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function isTableRow(line: string) {
  return line.includes("|") && splitTableRow(line).length > 1;
}

function isTableSeparator(line: string) {
  if (!isTableRow(line)) {
    return false;
  }

  return splitTableRow(line).every((cell) =>
    /^:?-{3,}:?$/.test(cell.replace(/\s/g, "")),
  );
}

function parseTable(lines: string[], startIndex: number) {
  const firstLine = lines[startIndex]?.trim() ?? "";
  const secondLine = lines[startIndex + 1]?.trim() ?? "";

  if (!isTableRow(firstLine) || !isTableSeparator(secondLine)) {
    return null;
  }

  const headers = splitTableRow(firstLine);
  const rows: string[][] = [];
  let index = startIndex + 2;

  while (index < lines.length && isTableRow(lines[index]?.trim() ?? "")) {
    rows.push(splitTableRow(lines[index] ?? ""));
    index += 1;
  }

  return {
    block: {
      type: "table",
      headers,
      rows,
    } satisfies MessageBlock,
    endIndex: index - 1,
  };
}

function cleanHeadingText(text: string) {
  return text
    .replace(/^\*\*(.+)\*\*$/, "$1")
    .replace(/^__(.+)__$/, "$1")
    .replace(/:$/, "")
    .trim();
}

function parseMessageBlocks(content: string): MessageBlock[] {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: MessageBlock[] = [];
  let paragraphLines: string[] = [];
  let activeList: Extract<
    MessageBlock,
    { type: "ordered-list" | "unordered-list" }
  > | null = null;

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

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const rawLine = lines[lineIndex] ?? "";
    const line = rawLine.trim();

    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }

    const table = parseTable(lines, lineIndex);

    if (table) {
      flushParagraph();
      flushList();
      blocks.push(table.block);
      lineIndex = table.endIndex;
      continue;
    }

    if (/^-{3,}$/.test(line)) {
      flushParagraph();
      flushList();
      blocks.push({
        type: "divider",
      });
      continue;
    }

    const headingMatch = line.match(HEADING_PATTERN);
    const standaloneSectionMatch = line.match(STANDALONE_SECTION_PATTERN);

    if (headingMatch || standaloneSectionMatch) {
      flushParagraph();
      flushList();
      blocks.push({
        type: "heading",
        level: headingMatch?.[1]?.length === 2 ? 2 : 3,
        text: cleanHeadingText(
          headingMatch?.[2] ?? standaloneSectionMatch?.[1] ?? line,
        ),
      });
      continue;
    }

    if (line.startsWith(">")) {
      flushParagraph();
      flushList();

      const quoteLines: string[] = [];

      while (lineIndex < lines.length) {
        const quoteLine = (lines[lineIndex] ?? "").trim();

        if (!quoteLine.startsWith(">")) {
          break;
        }

        quoteLines.push(quoteLine.replace(/^>\s?/, ""));
        lineIndex += 1;
      }

      blocks.push({
        type: "paragraph",
        lines: quoteLines,
      });
      lineIndex -= 1;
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
        activeList.items[lastItemIndex] =
          `${activeList.items[lastItemIndex]} ${line}`.trim();
        continue;
      }
    }

    paragraphLines.push(line);
  }

  flushParagraph();
  flushList();

  return blocks;
}

function renderInlineContent(text: string, keyPrefix: string) {
  return text.split(INLINE_PATTERN).map((part, index) => {
    if (!part) {
      return null;
    }

    const isBold =
      (part.startsWith("**") && part.endsWith("**")) ||
      (part.startsWith("__") && part.endsWith("__"));

    if (!isBold) {
      if (part.startsWith("`") && part.endsWith("`")) {
        return (
          <code
            key={`${keyPrefix}-${index}`}
            className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[0.92em] font-medium text-slate-800"
          >
            {part.slice(1, -1)}
          </code>
        );
      }

      return <Fragment key={`${keyPrefix}-${index}`}>{part}</Fragment>;
    }

    return (
      <strong
        key={`${keyPrefix}-${index}`}
        className="font-semibold text-slate-900"
      >
        {part.slice(2, -2)}
      </strong>
    );
  });
}

function renderParagraphLines(lines: string[], keyPrefix: string) {
  return lines.map((line, lineIndex) => (
    <Fragment key={`${keyPrefix}-line-${lineIndex}`}>
      {lineIndex > 0 ? <br /> : null}
      {renderInlineContent(line, `${keyPrefix}-line-${lineIndex}`)}
    </Fragment>
  ));
}

function getCalloutMeta(text: string) {
  const normalizedText = cleanHeadingText(text.replace(/^>\s?/, ""))
    .replace(/^\*\*([^*]+?)\*\*/, "$1")
    .replace(/^__([^_]+?)__/, "$1")
    .trim();

  if (!CALLOUT_PATTERN.test(normalizedText)) {
    return null;
  }

  if (/рекомендац|гипотез|проверь/i.test(normalizedText)) {
    return {
      Icon: Lightbulb,
      className:
        "border-blue-100 bg-blue-50/80 text-blue-950 [&_strong]:text-blue-950",
      iconClassName: "text-blue-600",
    };
  }

  return {
    Icon: CircleAlert,
    className:
      "border-amber-100 bg-amber-50/80 text-amber-950 [&_strong]:text-amber-950",
    iconClassName: "text-amber-600",
  };
}

function renderAssistantContent(content: string) {
  const blocks = parseMessageBlocks(content);

  return blocks.map((block, blockIndex) => {
    if (block.type === "heading") {
      return (
        <h3
          key={`heading-${blockIndex}`}
          className={cn(
            "flex items-center gap-2 font-semibold tracking-tight text-slate-950",
            block.level === 2
              ? "text-base sm:text-[17px]"
              : "text-sm sm:text-[15px]",
          )}
        >
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
          <span>
            {renderInlineContent(block.text, `heading-${blockIndex}`)}
          </span>
        </h3>
      );
    }

    if (block.type === "paragraph") {
      const calloutMeta = getCalloutMeta(block.lines.join(" "));

      if (calloutMeta) {
        const { Icon } = calloutMeta;

        return (
          <div
            key={`paragraph-${blockIndex}`}
            className={cn(
              "flex gap-2.5 rounded-2xl border px-3.5 py-3 leading-6",
              calloutMeta.className,
            )}
          >
            <Icon
              className={cn(
                "mt-0.5 h-4 w-4 shrink-0",
                calloutMeta.iconClassName,
              )}
            />
            <div className="min-w-0">
              {renderParagraphLines(block.lines, `paragraph-${blockIndex}`)}
            </div>
          </div>
        );
      }

      return (
        <p key={`paragraph-${blockIndex}`} className="text-slate-700">
          {renderParagraphLines(block.lines, `paragraph-${blockIndex}`)}
        </p>
      );
    }

    if (block.type === "table") {
      return (
        <div
          key={`table-${blockIndex}`}
          className="overflow-x-auto rounded-2xl border border-slate-200"
        >
          <table className="min-w-full border-collapse text-left text-xs leading-5 sm:text-[13px]">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                {block.headers.map((header, headerIndex) => (
                  <th
                    key={`table-${blockIndex}-header-${headerIndex}`}
                    className="border-b border-slate-200 px-3 py-2 font-semibold"
                  >
                    {renderInlineContent(
                      header,
                      `table-${blockIndex}-header-${headerIndex}`,
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {block.rows.map((row, rowIndex) => (
                <tr key={`table-${blockIndex}-row-${rowIndex}`}>
                  {block.headers.map((_, cellIndex) => (
                    <td
                      key={`table-${blockIndex}-row-${rowIndex}-cell-${cellIndex}`}
                      className="px-3 py-2 align-top text-slate-700"
                    >
                      {renderInlineContent(
                        row[cellIndex] ?? "",
                        `table-${blockIndex}-row-${rowIndex}-cell-${cellIndex}`,
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    if (block.type === "divider") {
      return (
        <div
          key={`divider-${blockIndex}`}
          className="h-px w-full bg-slate-200/80"
        />
      );
    }

    const ListTag = block.type === "ordered-list" ? "ol" : "ul";

    return (
      <ListTag
        key={`${block.type}-${blockIndex}`}
        className={cn(
          "space-y-2 pl-5 text-slate-700 marker:font-semibold marker:text-blue-500",
          block.type === "ordered-list" ? "list-decimal" : "list-disc",
        )}
      >
        {block.items.map((item, itemIndex) => (
          <li
            key={`${block.type}-${blockIndex}-item-${itemIndex}`}
            className="pl-1"
          >
            {renderInlineContent(
              item,
              `${block.type}-${blockIndex}-item-${itemIndex}`,
            )}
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
    <div
      className={cn(
        "flex w-full",
        isAssistant ? "justify-start" : "justify-end",
      )}
    >
      <div
        className={cn(
          "flex w-full max-w-4xl items-start gap-2.5 sm:gap-3",
          isAssistant
            ? "pr-3 sm:pr-8 md:pr-14"
            : "flex-row-reverse pl-3 sm:pl-8 md:pl-14",
        )}
      >
        <div
          className={cn(
            "mt-5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border shadow-sm sm:h-9 sm:w-9 sm:rounded-2xl",
            isAssistant
              ? "border-blue-200/80 bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-[0_10px_24px_-12px_rgba(37,99,235,0.9)]"
              : "border-slate-200 bg-white text-slate-600",
          )}
        >
          {isAssistant ? (
            <Bot className="h-4 w-4" />
          ) : (
            <User2 className="h-4 w-4" />
          )}
        </div>

        <div
          className={cn(
            "flex min-w-0 max-w-full flex-col",
            isAssistant ? "items-start" : "items-end",
          )}
        >
          <div className="mb-1.5 px-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
            {isAssistant ? "AI-финансист" : "Вы"}
          </div>
          <div
            className={cn(
              "min-w-0 max-w-full break-words rounded-[20px] border px-3.5 py-3 text-[13px] leading-6 sm:rounded-[22px] sm:px-4 sm:py-3.5 sm:text-sm",
              isAssistant ? "space-y-3.5" : "whitespace-pre-wrap",
              isAssistant
                ? "rounded-tl-md border-slate-200/90 bg-white text-slate-700 shadow-[0_12px_36px_-28px_rgba(15,23,42,0.7)]"
                : "rounded-tr-md border-blue-700 bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-[0_14px_30px_-18px_rgba(37,99,235,0.85)]",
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
    </div>
  );
}
