"use client";

import { useEffect } from "react";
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
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import TextInput from "../Inputs/TextInput/TextInput";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { isSystemDdsItem } from "@/lib/ddsDirectorySystem";

import { TreeItemData, ActivityType, TypeOfPayment,IncomeStatementLabels, IncomeStatementSection } from "@/types/types";

interface AddCategoryFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: TreeItemData, parentId?: string) => void;
  items?: TreeItemData[];
  isSubcategory?: boolean;
  isEditing?: boolean;
  initialData?: TreeItemData;
}

const createTempTreeItemId = () =>
  `TEMP_ID-${globalThis.crypto?.randomUUID?.() ?? Date.now()}`;

const AddCategoryForm = ({
  isOpen,
  onClose,
  items,
  onSubmit,
  isSubcategory = false,
  isEditing = false,
  initialData,
}: AddCategoryFormProps) => {
  const formSchema = z
    .object({
      name: z.string().min(1, "Введите название"),
      activityType: z.string().optional(),
      typeOfPayment: z.string().optional(),
      incomeStatementSection: z.string().optional(),
      description: z.string().optional(),
      parentId: z.string().optional(),
    })
    .superRefine((data, ctx) => {
      if (!isSubcategory && !isEditing && !data.activityType) {
        ctx.addIssue({ code: "custom", message: "Выберите вид деятельности", path: ["activityType"] });
      }
      if (isSubcategory && !isEditing && !data.parentId) {
        ctx.addIssue({ code: "custom", message: "Выберите родительскую категорию", path: ["parentId"] });
      }
      if (isSubcategory && !data.typeOfPayment) {
        ctx.addIssue({ code: "custom", message: "Выберите тип платежа", path: ["typeOfPayment"] });
      }
    });

  type FormData = z.infer<typeof formSchema>;

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    mode: "onChange",
    defaultValues: {
      name: initialData?.name || "",
      activityType: initialData?.activityType?.toString() || "",
      typeOfPayment: initialData?.typeOfPayment?.toString() || "",
      incomeStatementSection: initialData?.incomeStatementSection?.toString() || "",
      description: initialData?.description || "",
      parentId: initialData?.parentId || "",
    },
  });

  const paymentType =
    (useWatch({
      control: form.control,
      name: "typeOfPayment",
    }) || "") as TypeOfPayment | "";

  useEffect(() => {
    if (isOpen) {
      form.reset({
        name: initialData?.name || "",
        activityType: initialData?.activityType?.toString() || "",
        typeOfPayment: initialData?.typeOfPayment?.toString() || "",
        incomeStatementSection: initialData?.incomeStatementSection?.toString() || "",
        description: initialData?.description || "",
        parentId: initialData?.parentId || "",
      });
    }
  }, [form, initialData, isOpen]);

const handleSubmit = (values: FormData) => {
  const newItem: TreeItemData = {
    id: initialData?.id ?? createTempTreeItemId(),
    name: values.name,

    activityType: !isSubcategory && values.activityType
      ? (values.activityType as ActivityType)
      : undefined,

    typeOfPayment: isSubcategory && values.typeOfPayment
      ? (values.typeOfPayment as TypeOfPayment)
      : undefined,

    incomeStatementSection: isSubcategory && values.incomeStatementSection
      ? (values.incomeStatementSection as IncomeStatementSection)
      : undefined,

    isSystem: initialData?.isSystem ?? false,
    systemCode: initialData?.systemCode,
    isGroup: !isSubcategory,
    description: values.description,
    isDeleted: false,
    parentId: isSubcategory ? values.parentId : undefined,
    children: [],
  };

  onSubmit(newItem, values.parentId);
  onClose();
};




  const getAllItems = (items: TreeItemData[] = []): TreeItemData[] =>
    items.reduce((acc: TreeItemData[], item) => {
      const children = getAllItems(item.children);

      if (isSystemDdsItem(item) || item.isDeleted) {
        return [...acc, ...children];
      }

      return [...acc, item, ...children];
    }, []);

const getIncomeStatementOptions = (): IncomeStatementSection[] => {
  if (paymentType === "Outcoming") {
    return [
      "DirectExpense",
      "IndirectExpense",
      "OtherExpense",
      "Excluded",
    ];
  }

  if (paymentType === "Incoming") {
    return [
      "Revenue",
      "OtherIncome",
      "Excluded",
    ];
  }

  return [];
};


  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-h-[90vh] max-w-[600px] overflow-y-auto rounded-3xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-medium sm:text-2xl">
            {isEditing ? "Редактировать запись" : isSubcategory ? "Добавить подкатегорию" : "Добавить категорию"}
          </DialogTitle>
          <DialogDescription>
            {isEditing ? "Измените данные категории" : isSubcategory ? "Заполните данные подкатегории" : "Заполните данные категории"}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            
            className="mt-4 space-y-4 sm:space-y-6"
            autoComplete="off"
          >
            {/* Название */}
            <FormField control={form.control} name="name" render={({ field }) => (
              <TextInput field={field} labelText="Название" placeholder="Введите название" required />
            )} />

            {/* Родительская категория */}
            {isSubcategory && items && (
              <FormField control={form.control} name="parentId" render={({ field }) => (
                <FormItem>
                  <FormLabel>Родительская категория*</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="h-[60px] rounded-2xl">
                        <SelectValue placeholder="Выберите категорию" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {getAllItems(items).map(item => (
                        <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
            )}

            {/* Вид деятельности */}
            {!isSubcategory && (
              <FormField control={form.control} name="activityType" render={({ field }) => {
                const activityOptions: ActivityType[] = [
                  "Operating",
                  "Investment",
                  "Financial",
                  "TechnicalOperations",
                  "PersonalIncomeExpenses",
                ];
                return (
                  <FormItem>
                    <FormLabel>Вид деятельности*</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger className="h-[60px] rounded-2xl">
                          <SelectValue placeholder="Выберите вид деятельности" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {activityOptions.map((option) => (
                          <SelectItem key={option} value={option}>
                            {option === "Operating" ? "Операционная" :
                            option === "Investment" ? "Инвестиционная" :
                            option === "Financial" ? "Финансовая" :
                            option === "TechnicalOperations" ? "Технические операции" :
                            "Личные доходы / расходы"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                );
              }} />
            )}

            {/* Тип платежа */}
            {isSubcategory && (
              <FormField control={form.control} name="typeOfPayment" render={({ field }) => {
                const paymentOptions: TypeOfPayment[] = [
                  "Incoming",
                  "Outcoming",
                ];
                return (
                  <FormItem>
                    <FormLabel>Тип платежа*</FormLabel>
                    <Select value={field.value} onValueChange={val => {
                      field.onChange(val);
                      form.setValue("incomeStatementSection", "", {
                        shouldValidate: true,
                      });
                    }}>
                      <FormControl>
                        <SelectTrigger className="h-[60px] rounded-2xl">
                          <SelectValue placeholder="Выберите тип платежа" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {paymentOptions.map((option) => (
                          <SelectItem key={option} value={option}>
                            {option === "Incoming" ? "Поступление" : "Расход"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                );
              }} />
            )}

            {/* ОПиУ */}
            {isSubcategory && (
              <FormField control={form.control} name="incomeStatementSection" render={({ field }) => {
                const options = getIncomeStatementOptions();
                return (
                  <FormItem>
                    <FormLabel>Как учитывать в ОПиУ</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger className="h-[60px] rounded-2xl">
                          <SelectValue placeholder="Выберите вариант" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                     {options.map((val) => (
                      <SelectItem key={val} value={val.toString()}>
                        {IncomeStatementLabels[val]}
                      </SelectItem>
                    ))}

                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                );
              }} />
            )}

            {/* Описание */}
            <FormField control={form.control} name="description" render={({ field }) => (
              <TextInput field={field} labelText="Описание" placeholder="Введите описание" />
            )} />

            {/* Кнопки */}
            <div className="flex justify-end gap-4">
              <Button type="button" variant="outline" onClick={onClose} className="h-12 rounded-3xl px-8">Отмена</Button>
              <Button type="submit" className="h-12 rounded-3xl px-8 bg-green-500 text-white" disabled={!form.formState.isValid}>
                {isEditing ? "Сохранить" : "Добавить"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default AddCategoryForm;
