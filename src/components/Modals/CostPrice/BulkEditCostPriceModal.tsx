"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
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

interface BulkEditCostPriceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (editedFields: Record<string, number>) => void;
}

const formSchema = z.object({
  costPriceAmount: z
    .string()
    .refine((val) => val.trim() === "" || !isNaN(Number(val)), {
      message: "Введите корректное число",
    })
    .refine((val) => val.trim() === "" || Number(val) >= 0, {
      message: "Себестоимость не может быть отрицательной",
    }),
});


type FormData = z.infer<typeof formSchema>;

export default function BulkEditCostPriceModal({
  isOpen,
  onClose,
  onSave,
}: BulkEditCostPriceModalProps) {
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    mode: "onChange",
    defaultValues: {
      costPriceAmount: "",
    },
  });

  useEffect(() => {
    if (!isOpen) {
     form.reset({ costPriceAmount: "" });
    }
  }, [isOpen, form]);

  const onSubmit = (data: FormData) => {
  const numericCostPrice = Number(data.costPriceAmount);
  onSave({ costPriceAmount: isNaN(numericCostPrice) ? 0 : numericCostPrice });
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-h-[90vh] max-w-[600px] overflow-y-auto rounded-3xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-medium sm:text-2xl">
            Групповое редактирование
          </DialogTitle>
          <DialogDescription>
            Введите новую себестоимость для выбранных записей
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            className="mt-4 space-y-4 sm:space-y-6"
            autoComplete="off"
            onSubmit={form.handleSubmit(onSubmit)}
          >
            <FormField
              control={form.control}
              name="costPriceAmount"
              render={({ field }) => (
                <FormItem className="px-4 rounded-2xl space-y-2 bg-white">
                  <FormLabel className="text-base">Себестоимость</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      inputMode="decimal"
                      className="h-[60px] rounded-2xl"
                      placeholder="Введите себестоимость"
                      value={field.value}
                      onChange={(e) => {
                        field.onChange(e.target.value); // Строка, не число
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex justify-end gap-4 px-4">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="h-12 rounded-3xl px-8"
              >
                Отмена
              </Button>
              <Button type="submit" className="h-12 rounded-3xl px-8">
                Сохранить
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
