"use client";

import { Form, FormField, FormItem } from "@/components/ui/form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import DatePicker from "@/components/DatePicker/DatePicker";
import React, { useEffect, useRef, useState, useCallback } from 'react';

type FieldNames = "name" | "correspondentAccount" | "accountNumber" | "bic" | "bankName" | "remainder";

const formSchemaName = z.object({
  name: z.string()
    .trim()
    .min(1, "Именование обязательно для заполнения")
    .max(50, "Именование слишком длинное"),
});

const formSchemaBalanceDate = z.object({
  date: z.date({
    required_error: "Дата обязательна для заполнения",
  }),
});

const formSchemaAccountNumber = z.object({
  accountNumber: z.string()
    .trim()
    .length(20, "Длинна счета составляет 20 символов")
    .regex(/^\d+$/, "Только числа!")
});

const formSchemaBIC = z.object({
  bic: z.string()
    .trim()
    .length(9, "Длинна БИК составляет 9 символов")
    .regex(/^\d+$/, "Только цифры!"),
});

const formSchemaBankName = z.object({
  bankName: z.string().trim().min(1).max(30),
});

const formSchemaRemainder = z.object({
  remainder: z.union([
    z.number().int().min(0),
    z.string().refine(val => val === "" || !isNaN(Number(val)), {
      message: "Должно быть числом"
    })
  ]),
});

const formSchemaCorrespondentAccount = z.object({
  correspondentAccount: z.string()
    .trim()
    .length(20, "Длинна счета составляет 20 символов")
    .regex(/^\d+$/, "Только цифры!"),
});

type FormValues = {
  name: string;
  correspondentAccount: string;
  accountNumber: string;
  bic: string;
  bankName: string;
  remainder: number;
};

export function AccountBalanceFormField(
  {
    initialValue = "",
    id,
    field,
    placeholder,
    onSubmit,
    onCancel,
    hasError,
  }: {
    initialValue?: string | number;
    id: string;
    field: FieldNames;
    placeholder: string;
    onSubmit: (id: string, key: FieldNames, value: string | number) => void;
    onCancel: () => void;
    hasError?: boolean;
  }) {
  const fieldKey = field;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);
  const numbersFieldKeys = ["correspondentAccount", "bic", "accountNumber", "remainder"]

  const schema =
    fieldKey === "name" ? formSchemaName :
    fieldKey === "correspondentAccount" ? formSchemaCorrespondentAccount :
    fieldKey === "accountNumber" ? formSchemaAccountNumber :
    fieldKey === "bic" ? formSchemaBIC :
    fieldKey === "bankName" ? formSchemaBankName :
    formSchemaRemainder;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      correspondentAccount: "",
      accountNumber: "",
      bic: "",
      bankName: "",
      remainder: initialValue !== undefined ? Number(initialValue) : 0,
      [fieldKey]: initialValue !== undefined ? String(initialValue) : "",
    },
  });

  const handleSubmit = useCallback(() => {
    if (form.getValues()[fieldKey] !== initialValue) {
      if (isSubmitting) return;
      setIsSubmitting(true);
      
      form.trigger(fieldKey).then((isValid) => {
        if (isValid) {
          const formValue = form.getValues()[fieldKey];
          if (fieldKey === "remainder") {
            const numValue = Number(formValue);
            onSubmit(id, fieldKey, isNaN(numValue) ? 0 : numValue);
          } else {
            onSubmit(id, fieldKey, formValue || "");
          }
        }
        setIsSubmitting(false);
      });
    }
    onCancel();
  }, [form, fieldKey, id, onSubmit, onCancel, isSubmitting]);

  const handleChange = (value: string | number) => {
    form.setValue(fieldKey, value, { shouldValidate: true });
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (formRef.current && !formRef.current.contains(event.target as Node)) {
        handleSubmit();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [handleSubmit]);

  const getMaxLength = (field: FieldNames): number => {
    switch (field) {
      case "accountNumber":
        return 20;
      case "correspondentAccount":
        return 20;
      case "bic":
        return 9;
      case "bankName":
        return 30;
      case "name":
        return 50;
      default:
        return 50;
    }
  };

  return (
    <div className={`flex flex-row w-full items-center absolute inset-0 justify-start min-w-[98px]`} ref={formRef}>
      <Form {...form}>
        <form
          className="flex flex-col items-start gap-[13px] rounded-3xl w-full justify-start pr-8"
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
          autoComplete="off"
        >
          <FormField
            control={form.control}
            name={fieldKey}
            render={({ field, fieldState }) => (
              <FormItem className="w-full">
                <Input
                  placeholder={placeholder}
                  required={true}
                  type="text"
                  maxLength={getMaxLength(fieldKey)}
                  pattern={numbersFieldKeys.includes(fieldKey) ? "^[0-9]*$" : undefined}
                  inputMode={numbersFieldKeys.includes(fieldKey) ? "numeric" : "text"}
                  className={`mt-0 h-full min-h-10 rounded-2xl px-2 py-0 text-base text-gray-800 sm:max-w-80 ${
                    fieldState.error || hasError ? 'border-red-500 bg-red-50' : 'bg-gray-100'
                  }`}
                  style={{ marginTop: "0" }}
                  {...field}
                  onChange={(e) => {
                      field.onChange(e);
                      handleChange(e.target.value);
                  }}
                />
              </FormItem>
            )}
          />
        </form>
      </Form>
    </div>
  );
}

export function AccountBalanceFormDate
  ({
    initialValue = "",
    id,
    onSubmit,
    onCancel,
    fixMode = false,
  }: {
    initialValue?: string | number;
    id: string;
    onSubmit: (id: string, key: string, value: string) => void;
    onCancel: () => void;
    fixMode?: boolean,
  }) {

  const schema = formSchemaBalanceDate;

  const form = useForm<z.infer<typeof formSchemaBalanceDate>>({
    resolver: zodResolver(schema),
    defaultValues: {
      date: initialValue ? new Date(String(initialValue)) : undefined,
    },
  });

  const handleSubmit = (date: Date, initialDate: Date) => {
    if (date !== undefined && initialDate !== undefined && String(initialDate.toISOString()) !== initialValue) {
      // Форматируем дату в формате YYYY-MM-DD без timezone смещения
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const dateString = `${year}-${month}-${day}`;
      onSubmit(id, "balanceDate", dateString);
    }
    onCancel();
  };

  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (formRef.current && !formRef.current.contains(event.target as Node)) {
        const isDatePickerClick = (event.target as Element)?.closest('[data-radix-popper-content-wrapper]');
        if (!isDatePickerClick) {
          onCancel();
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <div className="flex flex-row w-full items-center absolute inset-0 justify-start" ref={formRef}>
      <Form {...form}>
        <form className="flex items-center gap-5 justify-start">
          <FormField
            control={form.control}
            name="date"
            render={({ field }) => (
              <FormItem className="flex items-center gap-2 justify-start">
               <DatePicker
                field={{
                  ...field,
                  onChange: (date: Date | null) => {
                    if (!date) {
                      field.onChange(null);
                      return;
                    }

                    field.onChange(date);
                    handleSubmit(date, date);
                  },
                }}
              />
              </FormItem>
            )}
          />
        </form>
      </Form>
    </div>
  );
}
