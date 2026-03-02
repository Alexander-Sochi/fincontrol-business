"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import TextInput from "@/components/Forms/Inputs/TextInput/TextInput";

import {
  TreeItemData,
  TypeOfPayment,IncomeStatementLabels,IncomeStatementSection
} from "@/types/types";

interface EditSubcategoryFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: TreeItemData) => void;
  initialData: TreeItemData | null;
}

const EditSubcategoryForm = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
}: EditSubcategoryFormProps) => {
  const [paymentType, setPaymentType] = useState<TypeOfPayment>(
    initialData?.typeOfPayment || "None"
  );

  // Схема валидации Zod
  const formSchema = z.object({
    name: z.string().min(1, "Введите название"),
    activityType: z.string().optional(),
    typeOfPayment: z.string().min(1, "Выберите тип платежа"),
    incomeStatementSection: z.string().min(1, "Выберите участие в ОПиУ"),
    description: z.string().optional(),
  });

  type FormData = z.infer<typeof formSchema>;

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      activityType: "",
      typeOfPayment: "",
      incomeStatementSection: "",
      description: "",
    },
  });

  // Обновляем форму при открытии или изменении initialData
  useEffect(() => {
    if (isOpen && initialData) {
      form.reset({
        name: initialData.name,
        typeOfPayment: initialData.typeOfPayment || "None",
        incomeStatementSection: initialData.incomeStatementSection || "",
        description: initialData.description || "",
      });
      setPaymentType(initialData.typeOfPayment || "None");
    }
  }, [isOpen, initialData, form]);

  const handleSubmit = (values: FormData) => {
    if (!initialData) return;

    const updatedItem: TreeItemData = {
      ...initialData,
      name: values.name,
      activityType: undefined,
      typeOfPayment: values.typeOfPayment as TypeOfPayment,
      incomeStatementSection: values.incomeStatementSection
        ? (values.incomeStatementSection as IncomeStatementSection)
        : undefined,
      description: values.description,
    };

    onSubmit(updatedItem);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-h-[90vh] max-w-[600px] overflow-y-auto rounded-3xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-medium sm:text-2xl">
            Редактировать подкатегорию
          </DialogTitle>
          <DialogDescription>
            Измените данные выбранной подкатегории
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="mt-4 space-y-4 sm:space-y-6"
            autoComplete="off"
          >
            {/* Поле Названия */}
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

            {/* Тип платежа */}
            <FormField
              control={form.control}
              name="typeOfPayment"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-base">Тип платежа*</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={(val) => {
                        field.onChange(val);
                        setPaymentType(val as TypeOfPayment);
                        form.setValue("incomeStatementSection", ""); // сброс при смене типа
                      }}
                    >
                      <FormControl>
                        <SelectTrigger className="h-[60px] rounded-2xl">
                          <SelectValue placeholder="Выберите тип платежа" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Incoming">Поступление</SelectItem>
                        <SelectItem value="Outcoming">Расход</SelectItem>
                      </SelectContent>
                    </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="incomeStatementSection"
              render={({ field }) => {
                const getOptions = () => {
                  const allOptions: IncomeStatementSection[] = [
                    "DirectExpense",
                    "IndirectExpense",
                    "OtherExpense",
                    "Revenue",
                    "OtherIncome",
                    "Excluded",
                  ];

                  if (paymentType === "Outcoming") {
                    return allOptions.filter((opt) =>
                      ["DirectExpense", "IndirectExpense", "OtherExpense", "Excluded"].includes(opt)
                    );
                  } else if (paymentType === "Incoming") {
                    return allOptions.filter((opt) =>
                      ["Revenue", "OtherIncome", "Excluded"].includes(opt)
                    );
                  }
                  return [];
                };

                const options = getOptions();

                return (
                  <FormItem>
                    <FormLabel>Как учитывать в ОПиУ*</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger className="h-[60px] rounded-2xl">
                          <SelectValue placeholder="Выберите вариант" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {options.map((option) => (
                          <SelectItem key={option} value={option}>
                            {IncomeStatementLabels[option]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                );
              }}
            />

            {/* Описание */}
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <TextInput
                  field={field}
                  labelText="Описание"
                  placeholder="Введите описание"
                />
              )}
            />

            {/* Кнопки действий */}
            <div className="flex justify-end gap-4 pt-2">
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
                style={{ backgroundColor: "#22C55E", color: "white" }}
                disabled={!form.formState.isValid}
              >
                Сохранить
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default EditSubcategoryForm;
