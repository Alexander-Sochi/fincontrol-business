"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Lock, X, Pencil } from "lucide-react";
import {
  SimpleTreeItemWrapper,
  TreeItemComponentProps,
} from "dnd-kit-sortable-tree";
import {
  TreeItemData,
  ActivityTypeLabels,TypeOfPaymentLabels,
  IncomeStatementLabels,
} from "@/types/types";
import { cn } from "@/lib/utils";
import { isSystemDdsItem } from "@/lib/ddsDirectorySystem";
import "./TreeItem.css";

interface ExtendedTreeItemProps
  extends TreeItemComponentProps<TreeItemData> {
  onEdit?: (item: TreeItemData) => void;
  onDelete?: (item: TreeItemData) => void;
  isDisabled?: boolean;
}

const TreeItem = React.forwardRef<HTMLDivElement, ExtendedTreeItemProps>(
  ({ onEdit, onDelete, isDisabled = false, ...props }, ref) => {
    if (props.item.isDeleted) return null;

    const isSystem = isSystemDdsItem(props.item);

    return (
      <SimpleTreeItemWrapper
        {...props}
        ref={ref}
        manualDrag
        showDragHandle={!isSystem}
        className={cn(
          props.depth === 0 ? "parent" : "child",
          isSystem && "system",
        )}
      >
        <div className="flex min-h-[50px] w-full items-center gap-2">

          {/* Название */}
          <div className="flex w-2/5 min-w-0 items-center gap-2">
            <span className="truncate">{props.item.name}</span>
            {isSystem ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                <Lock className="h-3 w-3" />
                Системная
              </span>
            ) : null}
          </div>

          {/* Вид деятельности */}
        <div className="w-1/6 text-center">
          {props.item.activityType !== undefined
            ? ActivityTypeLabels[props.item.activityType]
            : "—"}
        </div>
          {/* ОПиУ */}
        <div className="w-1/6 text-center">
          {props.item.parentId &&
          props.item.incomeStatementSection !== undefined
            ? IncomeStatementLabels[props.item.incomeStatementSection]
            : "—"}
        </div>

         {/* Тип платежа */}
        <div className="w-1/6 text-center">
          {props.item.parentId && props.item.typeOfPayment !== undefined
            ? TypeOfPaymentLabels[props.item.typeOfPayment]
            : "—"}
        </div>
          

          {/* Кнопки */}
          <div className="flex w-1/5 justify-end gap-2">
            <Button
              variant="ghost"
              size="icon"
              disabled={isSystem || isDisabled}
              onClick={() => onEdit?.(props.item)}
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              disabled={isSystem || isDisabled}
              onClick={() => onDelete?.(props.item)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

        </div>
      </SimpleTreeItemWrapper>
    );
  }
);

TreeItem.displayName = "TreeItem";
export default TreeItem;
