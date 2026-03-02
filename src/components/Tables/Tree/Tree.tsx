"use client";
import { SortableTree, TreeItems, TreeItemComponentProps } from "dnd-kit-sortable-tree";
import TreeItem from "./TreeItem/TreeItem";
import { TreeItemData } from "@/types/types";
import { useMemo } from "react";
import React from "react";

interface TreeProps {
  items: TreeItems<TreeItemData>;
  setItems: (data: TreeItemData[]) => void;
  onEdit?: (item: TreeItemData) => void;
  onDelete?: (item: TreeItemData) => void;
}

export default function Tree({ items, setItems, onEdit, onDelete }: TreeProps) {
  const TreeItemComponent = useMemo(() => {
    const Component = React.forwardRef<HTMLDivElement, TreeItemComponentProps<TreeItemData>>((props, ref) => (
      <TreeItem {...props} ref={ref} onEdit={onEdit} onDelete={onDelete} />
    ));
    Component.displayName = 'TreeItemComponent';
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
