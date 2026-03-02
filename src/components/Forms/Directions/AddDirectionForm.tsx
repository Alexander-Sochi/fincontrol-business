"use client";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import TextInput from "../Inputs/TextInput/TextInput";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DirectionItemData } from "@/types/types";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useEffect } from "react";

interface AddDirectionFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: DirectionItemData, parentId?: string) => void;
  items?: DirectionItemData[];
  isSubcategory?: boolean;
  isEditing?: boolean;
  initialData?: DirectionItemData;
}

const AddDirectionForm = ({ 
  isOpen,
  onClose,
  onSubmit,
  items,
  isSubcategory = false,
  isEditing = false,
  initialData
}: AddDirectionFormProps) => {
  const formSchema = z.object({
    name: z.string().min(1, "Введите название"),
    parentId: z.string().min(1, "Выберите родительское направление").optional().or(z.literal("")),
  });

  type FormData = z.infer<typeof formSchema>;

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: initialData?.name || "",
      parentId: "",
    },
  });

  useEffect(() => {
    if (initialData) {
      form.reset({
        name: initialData.name,
        parentId: "",
      });
    }
  }, [form, initialData]);

  const handleSubmit = (values: FormData) => {
    const newItem: DirectionItemData = {
      id: initialData?.id || `TEMP_ID-${new Date().getTime()}`,
      name: values.name,
      isGroup: initialData ? initialData.isGroup : !isSubcategory,
      children: initialData?.children || [],
      isDeleted: false,
    };
    
    if (isSubcategory && values.parentId) {
      onSubmit(newItem, values.parentId);
    } else {
      onSubmit(newItem);
    }
    form.reset();
    onClose();
  };

  const getAllItems = (items: DirectionItemData[] = []): DirectionItemData[] => {
    return items.reduce((acc: DirectionItemData[], item) => {
      if (!item.isDeleted) {
        return [...acc, item, ...getAllItems(item.children)];
      }
      return acc;
    }, []);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-h-[90vh] max-w-[600px] overflow-y-auto rounded-3xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-medium sm:text-2xl">
            {isEditing 
              ? "Редактировать направление" 
              : isSubcategory 
                ? "Добавить поднаправление" 
                : "Добавить направление"
            }
          </DialogTitle>
          <DialogDescription>
            {isEditing 
              ? "Измените данные направления" 
              : isSubcategory 
                ? "Заполните данные поднаправления" 
                : "Заполните данные направления"
            }
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form 
            onSubmit={form.handleSubmit(handleSubmit)} 
            className="mt-4 space-y-4 sm:space-y-6"
            autoComplete="off"
          >
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <TextInput
                  field={field}
                  labelText="Название"
                  placeholder="Введите название"
                  required
                />
              )}
            />

            {isSubcategory && !isEditing && items && (
              <FormField
                control={form.control}
                name="parentId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base">Родительское направление*</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="h-[60px] rounded-2xl">
                          <SelectValue placeholder="Выберите направление" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {getAllItems(items).map((item) => (
                          <SelectItem key={item.id} value={item.id}>
                            {item.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <div className="flex justify-end gap-4">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="h-12 rounded-3xl px-8"
              >
                Отмена
              </Button>
              <Button
                type="submit"
                variant="default"
                className="h-12 rounded-3xl px-8"
                style={{ backgroundColor: '#22C55E', color: "white" }} 
                disabled={!form.formState.isValid}
              >
                {isEditing ? "Сохранить" : "Добавить"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default AddDirectionForm; 