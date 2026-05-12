"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Search } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  getDdsDirectoryDisplayName,
  isUnallocatedDdsItem,
} from "@/lib/ddsDirectorySystem";
import { AdditionalDataTransaction } from "@/types/types";

export interface TransactionFiltersUI {
  dateFrom: Date | null;
  dateTo: Date | null;
  accountId: string | null;
  ddsDirectoryId: string | null;
  typeOfPayment: string | null;
  searchQuery: string | null;
}

const filterSchema = z.object({
  searchQuery: z.string(),
  accountId: z.string().nullable(),
  ddsDirectoryId: z.string().nullable(),
  typeOfPayment: z.enum(["None", "Incoming", "Outcoming"]).nullable(),
});

type FilterFormValues = z.infer<typeof filterSchema>;

interface FiltersProps {
  additionalData: Partial<AdditionalDataTransaction>;
  onFiltersChange: (filters: Partial<TransactionFiltersUI>) => void;
}

export default function Filters({
  additionalData,
  onFiltersChange,
}: FiltersProps) {
  const unallocatedDds =
    additionalData.ddsDirectory?.filter((dds) => isUnallocatedDdsItem(dds)) ??
    [];
  const regularDds =
    additionalData.ddsDirectory?.filter((dds) => !isUnallocatedDdsItem(dds)) ??
    [];

  const form = useForm<FilterFormValues>({
    resolver: zodResolver(filterSchema),
    defaultValues: {
      searchQuery: "",
      accountId: null,
      ddsDirectoryId: null,
      typeOfPayment: null,
    },
  });

  const onSubmit = (data: FilterFormValues) => {
    onFiltersChange({
      searchQuery: data.searchQuery.trim() || null,
      accountId: data.accountId === "all" ? null : data.accountId,
      ddsDirectoryId:
        data.ddsDirectoryId === "all" ? null : data.ddsDirectoryId,
      typeOfPayment: data.typeOfPayment?.toString() ?? null,
    });
  };

  const handleReset = () => {
    form.reset({
      searchQuery: "",
      accountId: null,
      ddsDirectoryId: null,
      typeOfPayment: null,
    });

    onFiltersChange({
      dateFrom: null,
      dateTo: null,
      searchQuery: null,
      accountId: null,
      ddsDirectoryId: null,
      typeOfPayment: null,
    });
  };

  return (
    <div className="space-y-2.5 px-1.5">
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="grid gap-2 sm:grid-cols-2 min-[1450px]:grid-cols-4"
        >
          <FormField
            control={form.control}
            name="searchQuery"
            render={({ field }) => (
              <FormItem className="w-full sm:col-span-2 min-[1450px]:col-span-2">
                <FormLabel className="text-[11px] font-medium text-gray-500">
                  Поиск
                </FormLabel>
                <FormControl>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      placeholder="Например: аренда офиса"
                      className="h-[36px] rounded-xl border-slate-200 bg-white pl-10 text-[12px]"
                    />
                  </div>
                </FormControl>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="accountId"
            render={({ field }) => (
              <FormItem className="w-full">
                <FormLabel className="text-[11px] font-medium text-gray-500">
                  Счет
                </FormLabel>
                <Select
                  value={field.value ?? "all"}
                  onValueChange={field.onChange}
                >
                  <FormControl>
                    <SelectTrigger className="h-[36px] rounded-xl text-[12px]">
                      <SelectValue placeholder="Счет" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="all">Все счета</SelectItem>
                    {additionalData.accounts?.map((account) => (
                      <SelectItem key={account.id} value={account.id}>
                        {account.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="ddsDirectoryId"
            render={({ field }) => (
              <FormItem className="w-full">
                <FormLabel className="text-[11px] font-medium text-gray-500">
                  DDS
                </FormLabel>
                <Select
                  value={field.value ?? "all"}
                  onValueChange={field.onChange}
                >
                  <FormControl>
                    <SelectTrigger className="h-[36px] rounded-xl text-[12px]">
                      <SelectValue placeholder="DDS" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="all">Все DDS</SelectItem>
                    {unallocatedDds.length ? (
                      <>
                        <SelectSeparator />
                        {unallocatedDds.map((dds) => (
                          <SelectItem key={dds.id} value={dds.id}>
                            {`Требуют разнесения: ${getDdsDirectoryDisplayName(dds)}`}
                          </SelectItem>
                        ))}
                        <SelectSeparator />
                      </>
                    ) : null}
                    {regularDds.map((dds) => (
                      <SelectItem key={dds.id} value={dds.id}>
                        {getDdsDirectoryDisplayName(dds)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="typeOfPayment"
            render={({ field }) => (
              <FormItem className="w-full">
                <FormLabel className="text-[11px] font-medium text-gray-500">
                  Тип
                </FormLabel>
                <Select
                  value={field.value ?? "all"}
                  onValueChange={(value) =>
                    field.onChange(value === "all" ? null : value)
                  }
                >
                  <FormControl>
                    <SelectTrigger className="h-[36px] rounded-xl text-[12px]">
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="all">Все</SelectItem>
                    <SelectItem value="Incoming">Поступление</SelectItem>
                    <SelectItem value="Outcoming">Расход</SelectItem>
                  </SelectContent>
                </Select>
              </FormItem>
            )}
          />

          <div className="flex flex-col gap-2 sm:col-span-2 sm:flex-row min-[1450px]:col-span-4 min-[1450px]:justify-end">
            <Button
              type="submit"
              className="h-[36px] w-full rounded-xl px-4 text-[12px] sm:w-auto"
            >
              Применить
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-[36px] w-full rounded-xl px-4 text-[12px] sm:w-auto"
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
