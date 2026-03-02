"use client";
import React, { useMemo } from "react";
import { SortableTree, TreeItems, TreeItemComponentProps } from "dnd-kit-sortable-tree";
import DirectionTreeItem from "./DirectionTreeItem/DirectionTreeItem";
import { DirectionItemData } from "@/types/types";

interface DirectionTreeProps {
  items: TreeItems<DirectionItemData>;
  setItems: (data: DirectionItemData[]) => void;
  onEdit?: (item: DirectionItemData) => void;
  onDelete?: (item: DirectionItemData) => void;
}

export default function DirectionTree({ items, setItems, onEdit, onDelete }: DirectionTreeProps) {
  const TreeItemComponent = useMemo(() => {
    const Component = React.forwardRef<HTMLDivElement, TreeItemComponentProps<DirectionItemData>>((props, ref) => (
      <DirectionTreeItem {...props} ref={ref} onEdit={onEdit} onDelete={onDelete} />
    ));
    Component.displayName = 'DirectionTreeItemComponent';
    return Component;
  }, [onEdit, onDelete]);

  return (
    items.length === 0 ? (
      <div className="w-full text-center">
        Нет данных
      </div>
    ) : (
    <SortableTree
      items={items}
      onItemsChanged={setItems}
      TreeItemComponent={TreeItemComponent}
    />
    )
  );
} 