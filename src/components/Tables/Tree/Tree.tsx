"use client";
import {
  SortableTree,
  TreeItems,
  TreeItemComponentProps,
  type SortableTreeProps,
} from "dnd-kit-sortable-tree";
import TreeItem from "./TreeItem/TreeItem";
import { TreeItemData } from "@/types/types";
import { useCallback, useMemo } from "react";
import React from "react";
import { isSystemDdsItem } from "@/lib/ddsDirectorySystem";

interface TreeProps {
  items: TreeItems<TreeItemData>;
  setItems: (data: TreeItemData[]) => void;
  onChange?: () => void;
  onEdit?: (item: TreeItemData) => void;
  onDelete?: (item: TreeItemData) => void;
}

type TreeChangeReason = Parameters<
  SortableTreeProps<TreeItemData, HTMLDivElement>["onItemsChanged"]
>[1];

type RuntimeTreeItemData = TreeItemData & {
  canHaveChildren?: unknown;
  disableSorting?: unknown;
};

const decorateItemsForDnd = (
  items: TreeItems<TreeItemData>,
): TreeItems<TreeItemData> =>
  items.map((item) => ({
    ...item,
    canHaveChildren: isSystemDdsItem(item) ? false : item.canHaveChildren,
    children: item.children?.length ? decorateItemsForDnd(item.children) : [],
  }));

const stripDndRuntimeFields = (
  items: TreeItems<TreeItemData>,
): TreeItemData[] =>
  items.map((item) => {
    const rest = { ...(item as RuntimeTreeItemData) };
    const children = rest.children ?? [];

    delete rest.canHaveChildren;
    delete rest.disableSorting;

    return {
      ...(rest as TreeItemData),
      children: stripDndRuntimeFields(children),
    };
  });

export default function Tree({
  items,
  setItems,
  onChange,
  onEdit,
  onDelete,
}: TreeProps) {
  const TreeItemComponent = useMemo(() => {
    const Component = React.forwardRef<HTMLDivElement, TreeItemComponentProps<TreeItemData>>((props, ref) => (
      <TreeItem {...props} ref={ref} onEdit={onEdit} onDelete={onDelete} />
    ));
    Component.displayName = 'TreeItemComponent';
    return Component;
  }, [onEdit, onDelete]);

  const decoratedItems = useMemo(() => decorateItemsForDnd(items), [items]);

  const handleItemsChanged = useCallback(
    (nextItems: TreeItems<TreeItemData>, reason: TreeChangeReason) => {
      if (
        reason.type === "dropped" &&
        (isSystemDdsItem(reason.draggedItem) ||
          isSystemDdsItem(reason.droppedToParent))
      ) {
        return;
      }

      setItems(stripDndRuntimeFields(nextItems));

      if (reason.type === "dropped" || reason.type === "removed") {
        onChange?.();
      }
    },
    [onChange, setItems],
  );

  return (
    items.length === 0 ? (
      <div className="w-full text-center">
        Нет данных
      </div>
    ) : (
      <SortableTree
      items={decoratedItems}
      onItemsChanged={handleItemsChanged}
      TreeItemComponent={TreeItemComponent}
    />
    )
  );
}
