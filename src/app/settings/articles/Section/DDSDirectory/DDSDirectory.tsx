"use client";

import { Button } from "@/components/ui/button";
import Tree from "@/components/Tables/Tree/Tree";
import Loader from "@/components/LoaderForTables/Loader";
import {
  fetchDDSDirectory,
  saveDDSDirectory,
} from "@/lib/ddsDirectory";
import { useState, useEffect } from "react";
import { TreeItemData } from "@/types/types";
import AddCategoryForm from "@/components/Forms/DDSDirectory/AddCategoryForm";
import EditSubcategoryForm from "./EditSubcategoryForm";

export default function DDSDirectory() {
  const [isLoading, setLoading] = useState(true);
  const [data, setData] = useState<TreeItemData[]>([]);
  const [isChanged, setChanged] = useState(false);

  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [isAddingSubcategory, setIsAddingSubcategory] =
    useState(false);

  const [isInitialData, setIsInitialData] = useState(true);
  const [editingItem, setEditingItem] = useState<TreeItemData | null>(
    null
  );
  useEffect(() => {
    const load = async () => {
      const result = await fetchDDSDirectory();

      if (result) {
        setData(result);
        setIsInitialData(result.length === 0);
      }

      setLoading(false);
    };

    load();
  }, []);

  // Защита от ухода
  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (!isChanged) return;
      event.preventDefault();
      return (event.returnValue =
        "На странице были изменения. Покинуть?");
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
    items.map(item => {
      if (item.id === parentId) {
        return {
          ...item,
          children: [
            ...item.children,
            {
              ...newItem,
              parentId,     // ⬅️ фикс
              isGroup: false,
              children: [], // ⬅️ подкатегория НЕ может иметь детей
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

  setData(prev => addChild(prev));
  setChanged(true);
};



  const handleEdit = (item: TreeItemData) => {
    setEditingItem(item);
  };

  const handleAcceptEdit = (updatedItem: TreeItemData) => {
    setChanged(true);

    const updateTree = (items: TreeItemData[]): TreeItemData[] => {
      return items.map((item) => {
        if (item.id === updatedItem.id) {
          return { ...updatedItem, children: item.children };
        }
        if (item.children.length > 0) {
          return { ...item, children: updateTree(item.children) };
        }
        return item;
      });
    };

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
    setChanged(true);

    const mark = (items: TreeItemData[]): TreeItemData[] =>
      items.map((i) => {
        if (i.id === item.id) {
          return {
            ...i,
            isDeleted: true,
            children: i.children.map((c) => ({
              ...c,
              isDeleted: true,
            })),
          };
        }
        if (i.children.length > 0) {
          return { ...i, children: mark(i.children) };
        }
        return i;
      });

    setData(mark(data));
  };

  const isEditingSub = editingItem?.parentId;

  return (
    <div className="min-w-max">
      <div className="mb-5 flex justify-between gap-4">
        <div className="flex gap-2">
          <Button
            variant="default"
            className="h-12 rounded-3xl px-8 text-base"
            onClick={() => setIsAddingCategory(true)}
          >
            Добавить категорию
          </Button>

          <Button
            variant="secondary"
            className="h-12 rounded-3xl px-8 text-base text-white"
            onClick={() => setIsAddingSubcategory(true)}
            disabled={data.length === 0}
          >
            Добавить подкатегорию
          </Button>
        </div>

        <Button
          variant="outline"
          className="h-12 rounded-3xl px-8 text-base text-white"
          style={{ backgroundColor: "#22C55E" }}
          disabled={!isChanged}
          onClick={handleSave}
        >
          Сохранить
        </Button>
      </div>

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
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      )}

      {/* Добавление категории */}
      <AddCategoryForm
        isOpen={isAddingCategory}
        onClose={() => setIsAddingCategory(false)}
        onSubmit={handleAddItem}
      />

      {/* Добавление подкатегории */}
    <AddCategoryForm
      isOpen={isAddingSubcategory}
      onClose={() => setIsAddingSubcategory(false)}
      onSubmit={handleAddSubItem}
      items={data}
      isSubcategory
    />


      {/* Редактирование подкатегории — новое окно */}
      {editingItem && isEditingSub && (
        <EditSubcategoryForm
          isOpen={true}
          onClose={() => setEditingItem(null)}
          onSubmit={handleAcceptEdit}
          initialData={editingItem}
        />
      )}

      {/* Редактирование категории (старое окно) */}
      {editingItem && !isEditingSub && (
        <AddCategoryForm
          isOpen={true}
          onClose={() => setEditingItem(null)}
          onSubmit={handleAcceptEdit}
          initialData={editingItem}
          isEditing
        />
      )}
    </div>
  );
}

