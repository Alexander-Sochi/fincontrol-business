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
  onChange?: (items: TreeItemData[]) => void;
  onEdit?: (item: TreeItemData) => void;
  onDelete?: (item: TreeItemData) => void;
  isDisabled?: boolean;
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
  isDisabled: boolean,
): TreeItems<TreeItemData> =>
  items.map((item) => {
    const disableSorting = isDisabled || isSystemDdsItem(item);

    return {
      ...item,
      canHaveChildren: disableSorting ? false : item.canHaveChildren,
      disableSorting: disableSorting ? true : item.disableSorting,
      children: item.children?.length
        ? decorateItemsForDnd(item.children, isDisabled)
        : [],
    };
  });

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
  isDisabled = false,
}: TreeProps) {
  const TreeItemComponent = useMemo(() => {
    const Component = React.forwardRef<HTMLDivElement, TreeItemComponentProps<TreeItemData>>((props, ref) => (
      <TreeItem
        {...props}
        ref={ref}
        onEdit={onEdit}
        onDelete={onDelete}
        isDisabled={isDisabled}
      />
    ));
    Component.displayName = 'TreeItemComponent';
    return Component;
  }, [isDisabled, onEdit, onDelete]);

  const decoratedItems = useMemo(
    () => decorateItemsForDnd(items, isDisabled),
    [isDisabled, items],
  );

  const handleItemsChanged = useCallback(
    (nextItems: TreeItems<TreeItemData>, reason: TreeChangeReason) => {
      if (isDisabled) {
        return;
      }

      if (
        reason.type === "dropped" &&
        (isSystemDdsItem(reason.draggedItem) ||
          isSystemDdsItem(reason.droppedToParent))
      ) {
        return;
      }

      const strippedItems = stripDndRuntimeFields(nextItems);

      setItems(strippedItems);

      if (reason.type === "dropped" || reason.type === "removed") {
        onChange?.(strippedItems);
      }
    },
    [isDisabled, onChange, setItems],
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
