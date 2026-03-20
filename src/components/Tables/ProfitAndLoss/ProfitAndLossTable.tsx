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
  const tableMinWidth = Math.max(920, 320 + columns.length * 140);

  /* ===================== SPARK CHART ===================== */
  const SparkChart = ({ rowData }: { rowData: TreeNode }) => {
    const values = columns
      .filter((col) => col !== "Итого")
      .map((col) => {
        const val = rowData.data?.[col];
        return typeof val === "number" ? val : 0;
      });

    if (values.length === 0) return null;

    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min > 0 ? max - min : 1;

    const width = 60;
    const height = 24;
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



  /* ===================== LEVEL ===================== */

  const getNodeLevel = (node: TreeNode): number => {
    const isRootLevel = nodes.some((rootNode) => rootNode.key === node.key);
    if (isRootLevel) return 0;

    const isDirectChildOfRoot = nodes.some((rootNode) =>
      rootNode.children?.some((child) => child.key === node.key)
    );
    if (isDirectChildOfRoot) return 1;

    const isChildOfLevel1 = nodes.some((rootNode) =>
      rootNode.children?.some((level1Node) =>
        level1Node.children?.some(
          (level2Node) => level2Node.key === node.key
        )
      )
    );
    if (isChildOfLevel1) return 2;

    return 3;
  };

  /* ===================== ROW STYLE ===================== */

  const rowClassName = (node: TreeNode) => {
    const level = getNodeLevel(node);
    const isLevel0 = level === 0;

    return {
      "group border-b border-gray-100 transition-colors duration-150": true,
      "bg-slate-50/60 hover:bg-slate-100": isLevel0,
      "bg-white hover:bg-blue-50/40": !isLevel0,
    };
  };

  /* ===================== VALUE FORMAT ===================== */

  const valueTemplate = (rowData: TreeNode, options: ColumnBodyOptions) => {
    const value = rowData.data?.[options.field as string];

    // Если значение отсутствует, используем 0
    const numericValue = value === undefined || value === null ? 0 : 
      (typeof value === "number" ? value : parseFloat(String(value)));

    if (isNaN(numericValue)) return value;

    let formattedValue: string | number = value;

    if (percentKeys.includes(String(rowData.key))) {
      formattedValue = `${numericValue.toFixed(1)} %`;
    } else {
      formattedValue = formatCurrency(numericValue);
    }

    let textColorClass = "text-slate-700 font-medium";

    if (numericValue < 0) {
      textColorClass = "text-rose-600 font-medium";
    }

    return (
      <div
        className={cn(
          textColorClass,
          "w-full truncate px-3 py-2 text-right text-sm tabular-nums 2xl:px-4 2xl:text-base"
        )}
      >
        {formattedValue}
      </div>
    );
  };

  /* ===================== NAME COLUMN ===================== */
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
        "group flex items-center justify-between py-2 gap-4",
        level === 0 && "pl-2",
        level === 1 && "pl-6",
        level === 2 && "pl-10",
        level >= 3 && "pl-14"
      )}
    >
      {/* LEFT: Название */}
      <div className="flex items-center flex-1 min-w-0">
        <span className="mr-2 flex items-center justify-center w-4 flex-shrink-0">
          {hasChildren && (
            <button
              type="button"
              onClick={toggle}
              className="flex items-center justify-center w-4 h-4 text-slate-400"
            >
              <ChevronDown
                className={cn(
                  "w-4 h-4 transition-transform duration-200",
                  !isExpanded && "-rotate-90"
                )}
              />
            </button>
          )}
        </span>

        <span className="truncate text-[15px] text-slate-600 2xl:text-[16px]">
          {rowData.data?.expense}
        </span>
      </div>

      {/* RIGHT: Trend */}
      {columns.length > 1 && (
        <div className="w-[60px] h-[24px] flex-shrink-0 overflow-hidden">
          <SparkChart rowData={rowData} />
        </div>
      )}
    </div>
  );
};

  /* ===================== EMPTY STATE ===================== */

  if (!nodes || nodes.length === 0) {
    return (
      <EmptyState
        title="За выбранный период нет данных"
        description="Попробуйте изменить даты или фильтры"
      />
    );
  }

  /* ===================== RENDER ===================== */

  return (
    <div className="overflow-x-auto">
      <TreeTable
        scrollable
        value={nodes}
        expandedKeys={expandedKeys}
        onToggle={(e) => setExpandedKeys(e.value)}
        rowClassName={rowClassName}
        tableStyle={{ minWidth: `${tableMinWidth}px` }}
        className="w-full min-w-max"
      >
      <Column
        field="expense"
        body={nameTemplate}
        header={
          <div className="pl-10 flex justify-between items-center">
            <span>Статья</span>
            {columns.length > 1 && <span className="w-[60px] text-center text-xs">Тренд</span>}
          </div>
        }
        className="w-[320px] 2xl:w-[360px]"
      />

      {columns.map((col, i) => (
        <Column
          key={i}
          field={col}
          header={col}
          body={valueTemplate}
          className="w-[140px] 2xl:w-[160px]"
        />
      ))}
      </TreeTable>
    </div>
  );
}
