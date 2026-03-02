"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { X, Pencil } from "lucide-react";
import {
  SimpleTreeItemWrapper,
  TreeItemComponentProps,
} from "dnd-kit-sortable-tree";
import { DirectionItemData } from "@/types/types";
import "../../../Tables/Tree/TreeItem/TreeItem.css";

interface ExtendedTreeItemProps extends TreeItemComponentProps<DirectionItemData> {
  onEdit?: (item: DirectionItemData) => void;
  onDelete?: (item: DirectionItemData) => void;
}

const DirectionTreeItem = React.forwardRef<HTMLDivElement, ExtendedTreeItemProps>(
  ({ onEdit, onDelete, ...props }, ref) => {
    const handleEdit = (e: React.MouseEvent) => {
      e.stopPropagation();
      onEdit?.(props.item);
    };

    const handleDelete = (e: React.MouseEvent) => {
      e.stopPropagation();
      onDelete?.(props.item);
    };

    if (props.item.isDeleted) {
      return null;
    }

    return (
      <SimpleTreeItemWrapper
        {...props}
        className={`${props.depth === 0 ? "parent" : "child"}`}
        ref={ref}
      >
        <div className="flex min-h-[50px] w-full items-center justify-between gap-2">
          <div
            className="truncate"
            style={{
              width: `calc(100% - ${props.depth * 18}px - ${props.childCount && props.childCount > 0 ? 18 : 0}px - 100px)`,
            }}
          >
            {props.item.name}
          </div>
          <div className="flex items-center justify-end gap-2 py-2" onClick={e => e.stopPropagation()}>
            <Button variant="ghost" size="icon" onClick={handleEdit}>
              <Pencil className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handleDelete}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </SimpleTreeItemWrapper>
    );
  }
);

DirectionTreeItem.displayName = "DirectionTreeItem";

export default DirectionTreeItem; 