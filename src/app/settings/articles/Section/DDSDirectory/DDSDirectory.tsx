"use client";

import { useEffect, useState } from "react";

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

  const handleAddItem = (item: TreeItemData) => {
    setChanged(true);
    setData((prev) => [...prev, item]);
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

    setData((prev) => addChild(prev));
    setChanged(true);
  };

  const handleEdit = (item: TreeItemData) => {
    if (isSystemDdsItem(item)) return;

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

    setData(updateTree(data));
    setEditingItem(null);
  };

  const handleSave = async () => {
    const usePost =
      isInitialData ||
      data.every((item) => item.id.startsWith("TEMP_ID"));

    const result = await saveDDSDirectory(data, usePost);

    if (result === "success") {
      setChanged(false);
      setIsInitialData(false);

      const updated = await fetchDDSDirectory();
      if (updated) setData(updated);
    }
  };

  const handleDelete = (item: TreeItemData) => {
    if (isSystemDdsItem(item)) return;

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

    setData(mark(data));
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
          >
            Добавить категорию
          </Button>

          <Button
            variant="secondary"
            className="h-12 rounded-3xl px-6 text-sm text-white sm:px-8 sm:text-base"
            onClick={() => setIsAddingSubcategory(true)}
            disabled={data.length === 0}
          >
            Добавить подкатегорию
          </Button>
        </div>

        <Button
          variant="outline"
          className="h-12 w-full rounded-3xl px-6 text-sm text-white sm:w-auto sm:px-8 sm:text-base"
          style={{ backgroundColor: "#22C55E" }}
          disabled={!isChanged}
          onClick={handleSave}
        >
          Сохранить
        </Button>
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
              setItems={setData}
              onChange={() => setChanged(true)}
              onEdit={handleEdit}
              onDelete={handleDelete}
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
