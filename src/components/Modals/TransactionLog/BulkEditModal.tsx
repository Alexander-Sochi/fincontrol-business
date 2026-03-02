"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { AdditionalDataTransaction } from "@/types/types";
import { useEffect, useState } from "react";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

import DatePicker from "@/components/DatePicker/DatePicker";

import { Checkbox } from "@/components/ui/checkbox";

interface BulkEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (editedFields: Record<string, string | number>) => void;
  additionalData: Partial<AdditionalDataTransaction>;
}

const formSchema = z.object({
  paymentDate: z.date().nullable(),
  accountId: z.string(),
  periodOpu: z.date().nullable(),
  ddsDirectoryId: z.string(),
  directionsId: z.string(),
  paymentAmount: z.number().optional(),
  taxRateId: z.string(),
  contractorsId: z.string(),
  whatPayingFor: z.string(),
  comment: z.string(),
});

type FormData = z.infer<typeof formSchema>;

export default function BulkEditModal({
  isOpen,
  onClose,
  onSave,

}: BulkEditModalProps) {
  const [selectedFields, setSelectedFields] = useState<Record<string, boolean>>(
    {}
  );
  const [hasChanges, setHasChanges] = useState(false);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      paymentDate: null,
      periodOpu: null,
      accountId: "",
      ddsDirectoryId: "",
      paymentAmount: undefined,
      directionsId: "",
      taxRateId: "",
      whatPayingFor: "",
      comment: "",
      contractorsId: "",
    },
  });

  useEffect(() => {
    if (isOpen) {
      form.reset({
        paymentDate: null,
        periodOpu: null,
        accountId: "",
        ddsDirectoryId: "",
        paymentAmount: undefined,
        directionsId: "",
        taxRateId: "",
        whatPayingFor: "",
        comment: "",
        contractorsId: "",
      });

      setSelectedFields({
        paymentDate: false,
        periodOpu: false,
        accountId: false,
        ddsDirectoryId: false,
        paymentAmount: false,
        directionsId: false,
        taxRateId: false,
        whatPayingFor: false,
        comment: false,
        contractorsId: false,
      });

      setHasChanges(false);
    }
  }, [isOpen, form]);

  const handleSelect = (key: string, value: boolean) => {
    setSelectedFields((prev) => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  const handleSubmit = (values: FormData) => {
    const editedFields: Record<string, string | number> = {};

    Object.entries(selectedFields).forEach(([key, isSelected]) => {
      if (isSelected && values[key as keyof FormData] != null) {
        const value = values[key as keyof FormData];
        if (value instanceof Date) {
          editedFields[key] = value.toISOString();
        } else {
          editedFields[key] = value as string | number;
        }
      }
    });

    if (Object.keys(editedFields).length > 0) {
      onSave(editedFields);
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-h-[90vh] max-w-[600px] overflow-y-auto rounded-3xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-medium sm:text-2xl">
            Групповое редактирование
          </DialogTitle>
          <DialogDescription>
            Выберите поля, которые хотите изменить для выбранных записей
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="mt-4 space-y-4 sm:space-y-6"
            autoComplete="off"
          >
            {/* paymentDate */}
            <FormField
              control={form.control}
              name="paymentDate"
              render={({ field }) => (
                <FormItem className="px-4 rounded-2xl space-y-2 bg-white">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={selectedFields.paymentDate}
                      onCheckedChange={(checked) =>
                        handleSelect("paymentDate", checked as boolean)
                      }
                    />
                    <FormLabel className="text-base">
                      Дата платежа ДДС:
                    </FormLabel>
                  </div>
                  <FormControl>
                    <DatePicker
                      field={{
                        value: field.value,
                        onChange: field.onChange,
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* periodOpu */}
            <FormField
              control={form.control}
              name="periodOpu"
              render={({ field }) => (
                <FormItem className="px-4 rounded-2xl space-y-2 bg-white">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={selectedFields.periodOpu}
                      onCheckedChange={(checked) =>
                        handleSelect("periodOpu", checked as boolean)
                      }
                    />
                    <FormLabel className="text-base">
                      Период ОПиУ:
                    </FormLabel>
                  </div>
                  <FormControl>
                    <DatePicker
                      field={{
                        value: field.value,
                        onChange: field.onChange,
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="submit"
                className="h-12 rounded-3xl px-8 text-base"
                disabled={!hasChanges}
              >
                Сохранить
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
