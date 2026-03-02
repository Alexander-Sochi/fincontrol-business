"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
} from "@/components/ui/form";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  AdditionalDataTransaction
} from "@/types/types";

/* ================= TYPES ================= */

export interface TransactionFiltersUI {
  dateFrom: Date | null;
  dateTo: Date | null;
  accountId: string | null;
  ddsDirectoryId: string | null;
  typeOfPayment: string | null;
}

const filterSchema = z.object({
  accountId: z.string().nullable(),
  ddsDirectoryId: z.string().nullable(),
  typeOfPayment: z.enum(["None", "Incoming", "Outcoming"]).nullable(),
});

type FilterFormValues = z.infer<typeof filterSchema>;

interface FiltersProps {
  additionalData: Partial<AdditionalDataTransaction>;
  onFiltersChange: (filters: Partial<TransactionFiltersUI>) => void;
}

/* ================= COMPONENT ================= */

export default function Filters({
  additionalData,
  onFiltersChange,
}: FiltersProps) {
  const form = useForm<FilterFormValues>({
    resolver: zodResolver(filterSchema),
    defaultValues: {
      accountId: null,
      ddsDirectoryId: null,
      typeOfPayment: null,
    },
  });



  /* ===== остальные фильтры ===== */
  const onSubmit = (data: FilterFormValues) => {
    onFiltersChange({
      accountId: data.accountId === "all" ? null : data.accountId,
      ddsDirectoryId:
        data.ddsDirectoryId === "all" ? null : data.ddsDirectoryId,
      typeOfPayment: data.typeOfPayment?.toString() ?? null,
    });
  };

  const handleReset = () => {
    form.reset();
    onFiltersChange({
      dateFrom: null,
      dateTo: null,
      accountId: null,
      ddsDirectoryId: null,
      typeOfPayment: null,
    });
  };

  return (
    <div className="space-y-4 px-3">

      {/* ===== Остальные фильтры ===== */}
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-wrap gap-3"
        >
          {/* Счет */}
          <FormField
            control={form.control}
            name="accountId"
            render={({ field }) => (
              <FormItem className="w-[180px]">
                <FormLabel className="text-gray-500">Счет</FormLabel>
                <Select
                  value={field.value ?? "all"}
                  onValueChange={field.onChange}
                >
                  <FormControl>
                    <SelectTrigger className="h-10 rounded-3xl">
                      <SelectValue placeholder="Счет" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="all">Все счета</SelectItem>
                    {additionalData.accounts?.map(acc => (
                      <SelectItem key={acc.id} value={acc.id}>
                        {acc.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormItem>
            )}
          />

          {/* ДДС */}
          <FormField
            control={form.control}
            name="ddsDirectoryId"
            render={({ field }) => (
              <FormItem className="w-[180px]">
                <FormLabel className="text-gray-500">ДДС</FormLabel>
                <Select
                  value={field.value ?? "all"}
                  onValueChange={field.onChange}
                >
                  <FormControl>
                    <SelectTrigger className="h-10 rounded-3xl">
                      <SelectValue placeholder="ДДС" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="all">Все ДДС</SelectItem>
                    {additionalData.ddsDirectory?.map(dds => (
                      <SelectItem key={dds.id} value={dds.id}>
                        {dds.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormItem>
            )}
          />

          {/* Тип платежа */}
          <FormField
            control={form.control}
            name="typeOfPayment"
            render={({ field }) => (
              <FormItem className="w-[180px]">
                <FormLabel className="text-gray-500">Тип</FormLabel>
                <Select
                  value={field.value ?? "all"}
                  onValueChange={v =>
                    field.onChange(v === "all" ? null : v)
                  }
                >
                  <FormControl>
                    <SelectTrigger className="h-10 rounded-3xl">
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="all">Все</SelectItem>
                    <SelectItem value="Incoming">
                      Поступление
                    </SelectItem>
                    <SelectItem value="Outcoming">
                      Расход
                    </SelectItem>
                  </SelectContent>
                </Select>
              </FormItem>
            )}
          />

          {/* Кнопки */}
          <div className="flex gap-2 items-end">
            <Button type="submit" className="h-10 rounded-3xl">
              Применить
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-10 rounded-3xl"
              onClick={handleReset}
            >
              Сбросить
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
