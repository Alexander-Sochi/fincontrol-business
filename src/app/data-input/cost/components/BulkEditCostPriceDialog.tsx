"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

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
import { Input } from "@/components/ui/input";

const bulkEditSchema = z.object({
  costPriceAmount: z
    .string()
    .min(1, "Укажите себестоимость.")
    .refine((value) => !Number.isNaN(Number(value.replace(",", "."))), {
      message: "Введите число.",
    })
    .refine((value) => Number(value.replace(",", ".")) >= 0, {
      message: "Себестоимость не может быть отрицательной.",
    }),
});

type BulkEditFormValues = z.infer<typeof bulkEditSchema>;

export default function BulkEditCostPriceDialog({
  open,
  selectedCount,
  isSaving,
  onClose,
  onSave,
}: {
  open: boolean;
  selectedCount: number;
  isSaving: boolean;
  onClose: () => void;
  onSave: (costPriceAmount: number) => Promise<void>;
}) {
  const form = useForm<BulkEditFormValues>({
    resolver: zodResolver(bulkEditSchema),
    mode: "onChange",
    defaultValues: {
      costPriceAmount: "",
    },
  });

  useEffect(() => {
    if (!open) {
      form.reset({ costPriceAmount: "" });
    }
  }, [form, open]);

  const handleSubmit = async (values: BulkEditFormValues) => {
    await onSave(Number(values.costPriceAmount.replace(",", ".")));
    form.reset({ costPriceAmount: "" });
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="max-w-[520px] rounded-[28px] border border-slate-200 bg-white p-0 shadow-[0_35px_100px_-48px_rgba(15,23,42,0.45)]">
        <div className="rounded-[28px] bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.14),transparent_40%),linear-gradient(180deg,rgba(248,250,252,1),rgba(255,255,255,1))] p-6">
          <DialogHeader className="space-y-2 text-left">
            <DialogTitle className="text-xl font-semibold text-slate-900">
              Групповое редактирование
            </DialogTitle>
            <DialogDescription className="text-sm leading-6 text-slate-600">
              Новая себестоимость будет применена к {selectedCount}{" "}
              {selectedCount === 1 ? "выбранной позиции" : "выбранным позициям"}
              .
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(handleSubmit)}
              className="mt-6 space-y-5"
            >
              <FormField
                control={form.control}
                name="costPriceAmount"
                render={({ field }) => (
                  <FormItem className="rounded-[22px] border border-slate-200 bg-white p-4 shadow-sm">
                    <FormLabel className="text-sm font-medium text-slate-700">
                      Себестоимость
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="number"
                        min="0"
                        step="0.01"
                        inputMode="decimal"
                        className="mt-2 h-12 rounded-2xl border-slate-200 bg-slate-50 px-4 text-base"
                        placeholder="Введите новое значение"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex flex-wrap justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 rounded-2xl px-5 text-sm font-medium"
                  onClick={onClose}
                  disabled={isSaving}
                >
                  Отмена
                </Button>
                <Button
                  type="submit"
                  className="h-11 rounded-2xl px-5 text-sm font-medium"
                  disabled={isSaving}
                >
                  {isSaving ? "Сохраняем..." : "Сохранить"}
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
