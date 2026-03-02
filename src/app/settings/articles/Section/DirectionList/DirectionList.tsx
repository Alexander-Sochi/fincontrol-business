"use client";

import { Button } from "@/components/ui/button";
import DirectionTree from "@/components/Tables/DirectionTree/DirectionTree";
import Loader from "@/components/LoaderForTables/Loader";
import { fetchDirections, saveDirections } from "@/lib/directions";
import { useState, useEffect } from "react";
import { DirectionItemData } from "@/types/types";
import AddDirectionForm from "@/components/Forms/Directions/AddDirectionForm";
import { toast } from "sonner";

export default function DirectionList() {
  const [isLoading, setLoading] = useState(true);
  const [data, setData] = useState<DirectionItemData[]>([]);
  const [isChanged, setChanged] = useState(false);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [isAddingSubcategory, setIsAddingSubcategory] = useState(false);
  const [isInitialData, setIsInitialData] = useState(true);
  const [editingItem, setEditingItem] = useState<DirectionItemData | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      const result = await fetchDirections();
      if (result) {
        setData(result);
        setIsInitialData(result.length === 0);
        setChanged(false)
      } else {
        setData([]);
      }
      setLoading(false);
    };

    fetchData();
  }, []);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (isChanged) {
        event.preventDefault();
        return 'На странице были внесены изменения, вы действительно хотите покинуть страницу?';
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isChanged]);

  useEffect(() => {
    const handleBeforeRouteChange = () => {
      if (isChanged) {
        if (!window.confirm("На странице были внесены изменения, вы действительно хотите покинуть страницу?")) {
          window.history.pushState(null, '', window.location.href);
        }
      }
    };

    window.addEventListener("popstate", handleBeforeRouteChange);
    return () => window.removeEventListener("popstate", handleBeforeRouteChange);
  }, [isChanged]);

  const handleAddItem = (newItem: DirectionItemData) => {
    setChanged(true);
    setData([...data, newItem]);
  };

  const handleAddSubItem = (newItem: DirectionItemData, parentId?: string) => {
    if (!parentId) return;
    setChanged(true);
    const addSubItemToParent = (items: DirectionItemData[]): DirectionItemData[] => {
      return items.map((item) => {
        if (item.id === parentId) {
          return {
            ...item,
            children: [...item.children, newItem],
          };
        }
        if (item.children.length > 0) {
          return {
            ...item,
            children: addSubItemToParent(item.children),
          };
        }
        return item;
      });
    };

    const updatedData = addSubItemToParent(data);
    setData(updatedData);
  };

  const handleEdit = (item: DirectionItemData) => {
    setEditingItem(item);
  };

  const handleAcceptEdit = (updatedItem: DirectionItemData) => {
    setChanged(true);
    const updateItemInTree = (items: DirectionItemData[]): DirectionItemData[] => {
      return items.map((item) => {
        if (item.id === updatedItem.id) {
          return { ...updatedItem, children: item.children };
        }
        if (item.children.length > 0) {
          return {
            ...item,
            children: updateItemInTree(item.children),
          };
        }
        return item;
      });
    };

    const updatedData = updateItemInTree(data);
    setData(updatedData);
    setEditingItem(null);
  };

  const handleSave = async () => {
    try {
      const shouldUsePost = isInitialData || data.every(item => item.id.startsWith('TEMP_ID'));
      const result = await saveDirections(data, shouldUsePost);
      
      if (result) {
        toast.success('Данные успешно сохранены');
        setChanged(false);
        setIsInitialData(false);
        
        const updatedData = await fetchDirections();
        if (updatedData) {
          setData(updatedData);
        }
      } else {
        toast.error('Ошибка при сохранении данных');
      }
    } catch (error) {
      console.error('Ошибка при сохранении:', error);
      toast.error('Ошибка при сохранении данных');
    }
  };

  const handleItemsChange = (newItems: DirectionItemData[]) => {
    setChanged(true);
    setData(newItems);
  };

  const handleDelete = (itemToDelete: DirectionItemData) => {
    setChanged(true);
    const markDeleted = (items: DirectionItemData[]): DirectionItemData[] => {
      return items.map(item => {
        if (item.id === itemToDelete.id) {
          return {
            ...item,
            isDeleted: true,
            children: item.children.map(child => ({ ...child, isDeleted: true }))
          };
        }
        if (item.children.length > 0) {
          return { ...item, children: markDeleted(item.children) };
        }
        return item;
      });
    };
    
    const updatedData = markDeleted(data);
    setData(updatedData);
  };

  return (
    <div className="min-w-max">
      <div className="mb-5 flex flex-wrap justify-between gap-4">
        <div className="flex gap-2">
          <Button
            variant="default"
            className="h-12 rounded-3xl px-8 text-base"
            onClick={() => setIsAddingCategory(true)}
          >
            Добавить направление
          </Button>
          <Button
            variant="secondary"
            className="h-12 rounded-3xl px-8 text-base text-white"
            onClick={() => setIsAddingSubcategory(true)}
            disabled={data.length === 0}
          >
            Добавить поднаправление
          </Button>
        </div>
        <Button
          variant="outline"
          className="h-12 rounded-3xl px-8 text-base"
          style={{ backgroundColor: '#22C55E', color: "white" }} 
          disabled={!isChanged}
          onClick={handleSave}
        >
          Сохранить
        </Button>
      </div>
      <div className="flex w-full items-center justify-between pb-6 pt-2.5 text-sm font-light text-gray-900">
        <div className="w-full text-start">
          Наименование
        </div>
      </div>
      {isLoading ? (
        <Loader />
      ) : (
        <DirectionTree items={data} setItems={handleItemsChange} onEdit={handleEdit} onDelete={handleDelete} />
      )}

      <AddDirectionForm
        isOpen={isAddingCategory}
        onClose={() => setIsAddingCategory(false)}
        onSubmit={handleAddItem}
      />

      <AddDirectionForm
        isOpen={isAddingSubcategory}
        onClose={() => setIsAddingSubcategory(false)}
        onSubmit={handleAddSubItem}
        items={data}
        isSubcategory
      />

      <AddDirectionForm
        isOpen={editingItem !== null}
        onClose={() => setEditingItem(null)}
        onSubmit={handleAcceptEdit}
        initialData={editingItem || undefined}
        isEditing
      />
    </div>
  );
}
