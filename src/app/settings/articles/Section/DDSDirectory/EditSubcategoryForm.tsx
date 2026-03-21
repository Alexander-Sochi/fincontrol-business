"use client";

import { useEffect } from "react";

import TextInput from "@/components/Forms/Inputs/TextInput/TextInput";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  IncomeStatementLabels,
  type IncomeStatementSection,
  type TreeItemData,
  type TypeOfPayment,
} from "@/types/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

interface EditSubcategoryFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: TreeItemData) => void;
  initialData: TreeItemData | null;
}

const formSchema = z.object({
  name: z.string().min(1, "Введите название"),
  activityType: z.string().optional(),
  typeOfPayment: z.string().min(1, "Выберите тип платежа"),
  incomeStatementSection: z.string().min(1, "Выберите участие в ОПиУ"),
  description: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

const getIncomeStatementOptions = (
  paymentType: TypeOfPayment,
): IncomeStatementSection[] => {
  const allOptions: IncomeStatementSection[] = [
    "DirectExpense",
    "IndirectExpense",
    "OtherExpense",
    "Revenue",
    "OtherIncome",
    "Excluded",
  ];

  if (paymentType === "Outcoming") {
    return allOptions.filter((option) =>
      ["DirectExpense", "IndirectExpense", "OtherExpense", "Excluded"].includes(
        option,
      ),
    );
  }

  if (paymentType === "Incoming") {
    return allOptions.filter((option) =>
      ["Revenue", "OtherIncome", "Excluded"].includes(option),
    );
  }

  return [];
};

const EditSubcategoryForm = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
}: EditSubcategoryFormProps) => {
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

  const paymentType = (
    useWatch({
      control: form.control,
      name: "typeOfPayment",
    }) ||
    initialData?.typeOfPayment ||
    "None"
  ) as TypeOfPayment;

  useEffect(() => {
    if (isOpen) {
      form.reset({
        name: initialData?.name || "",
        activityType: "",
        typeOfPayment: initialData?.typeOfPayment || "None",
        incomeStatementSection: initialData?.incomeStatementSection || "",
        description: initialData?.description || "",
      });
    }
  }, [form, initialData, isOpen]);

  const handleSubmit = (values: FormData) => {
    if (!initialData) {
      return;
    }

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

            <FormField
              control={form.control}
              name="typeOfPayment"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-base">Тип платежа*</FormLabel>
                  <Select
                    value={field.value}
                    onValueChange={(value) => {
                      field.onChange(value);
                      form.setValue("incomeStatementSection", "", {
                        shouldValidate: true,
                      });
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
                const options = getIncomeStatementOptions(paymentType);

                return (
                  <FormItem>
                    <FormLabel>Как учитывать в ОПиУ*</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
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
