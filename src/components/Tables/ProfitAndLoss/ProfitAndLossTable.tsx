"use client";

import { useState } from "react";
import { TreeTable } from "primereact/treetable";
import { Column, ColumnBodyOptions } from "primereact/column";
import { TreeNode } from "primereact/treenode";
import { ChevronDown } from "lucide-react";
import "../DDS/DDS.css";
import { formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";
import EmptyState from "@/components/EmptyState/EmptyState";
import ReportTableScrollArea from "@/components/Reports/ReportTableScrollArea";

interface ReportColumn {
  field: string;
  header: string;
  isTotal?: boolean;
}

const ARTICLE_COLUMN_WIDTH = 280;
const TREND_COLUMN_WIDTH = 72;
const VALUE_COLUMN_WIDTH = 168;
const TOTAL_COLUMN_WIDTH = 176;

export default function ProfitAndLossTable({
  nodes,
  columns,
}: {
  nodes: TreeNode[];
  columns: ReportColumn[];
}) {
  const [expandedKeys, setExpandedKeys] = useState<{
    [key: string]: boolean;
  }>({});

  const percentKeys = [
    "grossProfitMargin",
    "operatingProfitMargin",
    "netProfitMargin",
  ];
  const detailedColumns = columns.filter((column) => !column.isTotal);
  const tableWidth =
    ARTICLE_COLUMN_WIDTH +
    TREND_COLUMN_WIDTH +
    detailedColumns.length * VALUE_COLUMN_WIDTH +
    columns.filter((column) => column.isTotal).length * TOTAL_COLUMN_WIDTH;

  const SparkChart = ({ rowData }: { rowData: TreeNode }) => {
    const values = detailedColumns.map((column) => {
      const value = rowData.data?.[column.field];
      return typeof value === "number" ? value : 0;
    });

    if (values.length === 0) return null;

    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min > 0 ? max - min : 1;

    const width = 52;
    const height = 22;
    const padding = 2;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;

    const points = values.map((val, i) => {
      const x = padding + (i / (values.length - 1 || 1)) * chartWidth;
      const normalizedY = (val - min) / range;
      const y = padding + chartHeight - normalizedY * chartHeight;
      return `${x},${y}`;
    });

    return (
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <polyline
          points={points.join(" ")}
          fill="none"
          stroke="#3b82f6"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
        {values.map((val, i) => {
          const x = padding + (i / (values.length - 1 || 1)) * chartWidth;
          const normalizedY = (val - min) / range;
          const y = padding + chartHeight - normalizedY * chartHeight;

          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r="1"
              fill="#3b82f6"
              vectorEffect="non-scaling-stroke"
            />
          );
        })}
      </svg>
    );
  };

  const getNodeLevel = (node: TreeNode): number => {
    const isRootLevel = nodes.some((rootNode) => rootNode.key === node.key);
    if (isRootLevel) return 0;

    const isDirectChildOfRoot = nodes.some((rootNode) =>
      rootNode.children?.some((child) => child.key === node.key),
    );
    if (isDirectChildOfRoot) return 1;

    const isChildOfLevel1 = nodes.some((rootNode) =>
      rootNode.children?.some((level1Node) =>
        level1Node.children?.some((level2Node) => level2Node.key === node.key),
      ),
    );
    if (isChildOfLevel1) return 2;

    return 3;
  };

  const rowClassName = (node: TreeNode) => {
    const level = getNodeLevel(node);
    const isLevel0 = level === 0;

    return {
      "group border-b border-gray-100 transition-colors duration-150": true,
      "bg-slate-50/60 hover:bg-slate-100": isLevel0,
      "bg-white hover:bg-blue-50/40": !isLevel0,
    };
  };

  const valueTemplate = (rowData: TreeNode, options: ColumnBodyOptions) => {
    const field = String(options.field ?? "");
    const value = rowData.data?.[field];
    const numericValue =
      value === undefined || value === null
        ? 0
        : typeof value === "number"
          ? value
          : parseFloat(String(value));

    if (Number.isNaN(numericValue)) return value;

    const formattedValue = percentKeys.includes(String(rowData.key))
      ? `${numericValue.toFixed(1)} %`
      : formatCurrency(numericValue);

    const textColorClass =
      numericValue < 0
        ? "text-rose-600 font-medium"
        : "text-slate-700 font-medium";

    return (
      <div
        className={cn(
          textColorClass,
          "w-full truncate px-1.5 py-1.5 text-right text-xs tabular-nums",
        )}
      >
        {formattedValue}
      </div>
    );
  };

  const articleTemplate = (rowData: TreeNode) => {
    const level = getNodeLevel(rowData);
    const hasChildren = !!rowData.children?.length;
    const isExpanded = !!expandedKeys[rowData.key as string];
    const expenseLabel =
      rowData.data?.expense === undefined || rowData.data?.expense === null
        ? ""
        : String(rowData.data.expense);

    const toggle = () => {
      if (!rowData.key) return;

      setExpandedKeys((prev) => {
        const next = { ...prev };
        if (isExpanded) delete next[rowData.key as string];
        else next[rowData.key as string] = true;
        return next;
      });
    };

    return (
      <div
        className={cn(
          "group flex items-center justify-between gap-2 py-1.5",
          level === 0 && "pl-2",
          level === 1 && "pl-5",
          level === 2 && "pl-8",
          level >= 3 && "pl-11",
        )}
      >
        <div className="flex min-w-0 flex-1 items-center">
          <span className="mr-2 flex w-4 flex-shrink-0 items-center justify-center">
            {hasChildren && (
              <button
                type="button"
                onClick={toggle}
                className="flex h-4 w-4 items-center justify-center text-slate-400"
              >
                <ChevronDown
                  className={cn(
                    "h-4 w-4 transition-transform duration-200",
                    !isExpanded && "-rotate-90",
                  )}
                />
              </button>
            )}
          </span>

          <span
            className="truncate text-[13px] text-slate-600"
            title={expenseLabel}
            aria-label={expenseLabel}
          >
            {expenseLabel}
          </span>
        </div>
      </div>
    );
  };

  const trendTemplate = (rowData: TreeNode) => (
    <div className="flex items-center justify-center px-1 py-1.5">
      {detailedColumns.length > 1 ? (
        <div className="h-[22px] w-[52px] overflow-hidden">
          <SparkChart rowData={rowData} />
        </div>
      ) : (
        <span className="text-slate-300">-</span>
      )}
    </div>
  );

  if (!nodes || nodes.length === 0) {
    return (
      <EmptyState
        title="За выбранный период нет данных"
        description="Попробуйте изменить даты или фильтры"
      />
    );
  }

  return (
    <ReportTableScrollArea
      minWidth={tableWidth}
      hint="Листайте ОПиУ по периодам"
      className="min-w-0"
    >
      <TreeTable
        value={nodes}
        expandedKeys={expandedKeys}
        onToggle={(e) => setExpandedKeys(e.value)}
        rowClassName={rowClassName}
        tableStyle={{
          width: `${tableWidth}px`,
          minWidth: `${tableWidth}px`,
          tableLayout: "fixed",
        }}
        className="pnl-report-table"
      >
        <Column
          field="expense"
          body={articleTemplate}
          header={<div className="pl-4">Статья</div>}
          headerStyle={{
            width: `${ARTICLE_COLUMN_WIDTH}px`,
            minWidth: `${ARTICLE_COLUMN_WIDTH}px`,
          }}
          bodyStyle={{
            width: `${ARTICLE_COLUMN_WIDTH}px`,
            minWidth: `${ARTICLE_COLUMN_WIDTH}px`,
          }}
          className="w-[280px]"
        />

        <Column
          field="__trend"
          body={trendTemplate}
          header={<div className="text-center">Тренд</div>}
          headerStyle={{
            width: `${TREND_COLUMN_WIDTH}px`,
            minWidth: `${TREND_COLUMN_WIDTH}px`,
          }}
          bodyStyle={{
            width: `${TREND_COLUMN_WIDTH}px`,
            minWidth: `${TREND_COLUMN_WIDTH}px`,
          }}
          className="w-[72px]"
        />

        {columns.map((column) => {
          const columnWidth = column.isTotal
            ? TOTAL_COLUMN_WIDTH
            : VALUE_COLUMN_WIDTH;

          return (
            <Column
              key={column.field}
              field={column.field}
              header={
                <div className="w-full pr-1.5 text-right text-[11px] font-semibold tracking-[0.08em]">
                  {column.header}
                </div>
              }
              body={valueTemplate}
              headerStyle={{
                width: `${columnWidth}px`,
                minWidth: `${columnWidth}px`,
                maxWidth: `${columnWidth}px`,
              }}
              bodyStyle={{
                width: `${columnWidth}px`,
                minWidth: `${columnWidth}px`,
                maxWidth: `${columnWidth}px`,
              }}
              className={cn(
                "w-[168px] min-w-[168px] max-w-[168px]",
                column.isTotal && "w-[176px] min-w-[176px] max-w-[176px]",
              )}
            />
          );
        })}
      </TreeTable>
    </ReportTableScrollArea>
  );
}
