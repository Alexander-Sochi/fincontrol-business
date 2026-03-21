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

const TOTAL_COLUMN = "Итого";

export default function ProfitAndLossTable({
  nodes,
  columns,
}: {
  nodes: TreeNode[];
  columns: string[];
}) {
  const [expandedKeys, setExpandedKeys] = useState<{
    [key: string]: boolean;
  }>({});

  const percentKeys = [
    "grossProfitMargin",
    "operatingProfitMargin",
    "netProfitMargin",
  ];
  const tableMinWidth = Math.max(860, 280 + columns.length * 128);

  const SparkChart = ({ rowData }: { rowData: TreeNode }) => {
    const values = columns
      .filter((col) => col !== TOTAL_COLUMN)
      .map((col) => {
        const val = rowData.data?.[col];
        return typeof val === "number" ? val : 0;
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
    const value = rowData.data?.[options.field as string];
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
          "w-full truncate px-2 py-1.5 text-right text-xs tabular-nums 2xl:px-3 2xl:text-[13px]",
        )}
      >
        {formattedValue}
      </div>
    );
  };

  const nameTemplate = (rowData: TreeNode) => {
    const level = getNodeLevel(rowData);
    const hasChildren = !!rowData.children?.length;
    const isExpanded = !!expandedKeys[rowData.key as string];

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
          "group flex items-center justify-between gap-3 py-1.5",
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

          <span className="truncate text-[13px] text-slate-600 2xl:text-[14px]">
            {rowData.data?.expense}
          </span>
        </div>

        {columns.length > 1 && (
          <div className="h-[22px] w-[52px] flex-shrink-0 overflow-hidden">
            <SparkChart rowData={rowData} />
          </div>
        )}
      </div>
    );
  };

  if (!nodes || nodes.length === 0) {
    return (
      <EmptyState
        title="За выбранный период нет данных"
        description="Попробуйте изменить даты или фильтры"
      />
    );
  }

  return (
    <div className="table-scroll-shell overflow-x-auto">
      <TreeTable
        scrollable
        value={nodes}
        expandedKeys={expandedKeys}
        onToggle={(e) => setExpandedKeys(e.value)}
        rowClassName={rowClassName}
        tableStyle={{ minWidth: `${tableMinWidth}px` }}
        className="pnl-report-table w-full min-w-max"
      >
        <Column
          field="expense"
          body={nameTemplate}
          header={
            <div className="flex items-center justify-between pl-8 pr-3">
              <span>Статья</span>
              {columns.length > 1 && (
                <span className="w-[52px] text-center text-[10px]">Тренд</span>
              )}
            </div>
          }
          className="w-[280px] 2xl:w-[320px]"
        />

        {columns.map((col, i) => (
          <Column
            key={i}
            field={col}
            header={col}
            body={valueTemplate}
            className="w-[128px] 2xl:w-[144px]"
          />
        ))}
      </TreeTable>
    </div>
  );
}
