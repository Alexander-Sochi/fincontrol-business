"use client";

import { useCallback, useEffect, useState } from "react";

import AddCategoryForm from "@/components/Forms/DDSDirectory/AddCategoryForm";
import Loader from "@/components/LoaderForTables/Loader";
import Tree from "@/components/Tables/Tree/Tree";
import { Button } from "@/components/ui/button";
import { fetchDDSDirectory, saveDDSDirectory } from "@/lib/ddsDirectory";
import { isSystemDdsItem } from "@/lib/ddsDirectorySystem";
import { TreeItemData } from "@/types/types";

import EditSubcategoryForm from "./EditSubcategoryForm";

export default function DDSDirectory() {
  const [isLoading, setLoading] = useState(true);
  const [data, setData] = useState<TreeItemData[]>([]);
  const [isChanged, setChanged] = useState(false);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [isAddingSubcategory, setIsAddingSubcategory] = useState(false);
  const [isInitialData, setIsInitialData] = useState(true);
  const [editingItem, setEditingItem] = useState<TreeItemData | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      const result = await fetchDDSDirectory();

      if (result) {
        setData(result);
        setIsInitialData(result.length === 0);
      }

      setLoading(false);
    };

    void load();
  }, []);

  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (!isChanged) return;
      event.preventDefault();
      return (event.returnValue =
        "На странице были изменения. Покинуть страницу?");
    };

    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isChanged]);

  const persistData = useCallback(
    async (nextData: TreeItemData[]) => {
      setChanged(true);
      setIsSaving(true);

      try {
        const usePost =
          isInitialData ||
          nextData.every((item) => item.id.startsWith("TEMP_ID"));

        const result = await saveDDSDirectory(nextData, usePost);

        if (result !== "success") {
          return;
        }

        const updated = await fetchDDSDirectory();

        if (updated) {
          setData(updated);
        }

        setChanged(false);
        setIsInitialData(false);
      } catch (error) {
        console.error("autoSaveDDS error: ", error);
        setChanged(true);
      } finally {
        setIsSaving(false);
      }
    },
    [isInitialData],
  );

  const handleAddItem = (item: TreeItemData) => {
    setChanged(true);
    const nextData = [...data, item];

    setData(nextData);
    void persistData(nextData);
  };

  const handleAddSubItem = (newItem: TreeItemData, parentId?: string) => {
    if (!parentId) return;

    const addChild = (items: TreeItemData[]): TreeItemData[] =>
      items.map((item) => {
        if (item.id === parentId) {
          return {
            ...item,
            children: [
              ...item.children,
              {
                ...newItem,
                parentId,
                isGroup: false,
                children: [],
              },
            ],
          };
        }

        if (item.children.length > 0) {
          return {
            ...item,
            children: addChild(item.children),
          };
        }

        return item;
      });

    setChanged(true);
    const nextData = addChild(data);

    setData(nextData);
    void persistData(nextData);
  };

  const handleEdit = (item: TreeItemData) => {
    if (isSaving || isSystemDdsItem(item)) return;

    setEditingItem(item);
  };

  const handleAcceptEdit = (updatedItem: TreeItemData) => {
    setChanged(true);

    const updateTree = (items: TreeItemData[]): TreeItemData[] =>
      items.map((item) => {
        if (item.id === updatedItem.id) {
          return { ...updatedItem, children: item.children };
        }

        if (item.children.length > 0) {
          return { ...item, children: updateTree(item.children) };
        }

        return item;
      });

    const nextData = updateTree(data);

    setData(nextData);
    setEditingItem(null);
    void persistData(nextData);
  };

  const handleDelete = (item: TreeItemData) => {
    if (isSaving || isSystemDdsItem(item)) return;

    setChanged(true);

    const mark = (items: TreeItemData[]): TreeItemData[] =>
      items.map((currentItem) => {
        if (currentItem.id === item.id) {
          return {
            ...currentItem,
            isDeleted: true,
            children: currentItem.children.map((child) => ({
              ...child,
              isDeleted: true,
            })),
          };
        }

        if (currentItem.children.length > 0) {
          return { ...currentItem, children: mark(currentItem.children) };
        }

        return currentItem;
      });

    const nextData = mark(data);

    setData(nextData);
    void persistData(nextData);
  };

  const handleTreeItemsChange = (items: TreeItemData[]) => {
    setData(items);
  };

  const handleTreeChange = (items: TreeItemData[]) => {
    void persistData(items);
  };

  const isEditingSub = editingItem?.parentId;

  return (
    <div className="min-w-0">
      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="flex flex-wrap gap-2">
          <Button
            variant="default"
            className="h-12 rounded-3xl px-6 text-sm sm:px-8 sm:text-base"
            onClick={() => setIsAddingCategory(true)}
            disabled={isSaving}
          >
            Добавить категорию
          </Button>

          <Button
            variant="secondary"
            className="h-12 rounded-3xl px-6 text-sm text-white sm:px-8 sm:text-base"
            onClick={() => setIsAddingSubcategory(true)}
            disabled={data.length === 0 || isSaving}
          >
            Добавить подкатегорию
          </Button>
        </div>

      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[960px]">
          <div className="flex w-full items-center pb-6 pt-2.5 text-sm font-light text-gray-900">
            <div className="w-2/5 pl-4">Наименование</div>
            <div className="w-1/6 text-center">Вид деятельности</div>
            <div className="w-1/6 text-center">Участия в ОПиУ</div>
            <div className="w-1/6 text-center">Расход / Поступление</div>
            <div className="w-1/5 text-left">Описание</div>
          </div>

          {isLoading ? (
            <Loader />
          ) : (
            <Tree
              items={data}
              setItems={handleTreeItemsChange}
              onChange={handleTreeChange}
              onEdit={handleEdit}
              onDelete={handleDelete}
              isDisabled={isSaving}
            />
          )}
        </div>
      </div>

      <AddCategoryForm
        isOpen={isAddingCategory}
        onClose={() => setIsAddingCategory(false)}
        onSubmit={handleAddItem}
      />

      <AddCategoryForm
        isOpen={isAddingSubcategory}
        onClose={() => setIsAddingSubcategory(false)}
        onSubmit={handleAddSubItem}
        items={data}
        isSubcategory
      />

      {editingItem && isEditingSub ? (
        <EditSubcategoryForm
          isOpen={true}
          onClose={() => setEditingItem(null)}
          onSubmit={handleAcceptEdit}
          initialData={editingItem}
        />
      ) : null}

      {editingItem && !isEditingSub ? (
        <AddCategoryForm
          isOpen={true}
          onClose={() => setEditingItem(null)}
          onSubmit={handleAcceptEdit}
          initialData={editingItem}
          isEditing
        />
      ) : null}
    </div>
  );
}
