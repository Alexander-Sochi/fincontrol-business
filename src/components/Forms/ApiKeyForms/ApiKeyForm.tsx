"use client";

import { Form, FormField, FormItem } from "@/components/ui/form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import React, { useState, useRef, useCallback, useEffect } from "react";

type FieldSchema =
  | z.ZodObject<{ name: z.ZodString }>
  | z.ZodObject<{ token: z.ZodString }>
  | z.ZodObject<{ clientId: z.ZodString }>;

/* =======================
   1️⃣ РАСШИРЯЕМ ТИП
======================= */
export type FieldNames = "name" | "token" | "clientId";

/* =======================
   2️⃣ СХЕМЫ ВАЛИДАЦИИ
======================= */
const formSchemaName = z.object({
  name: z.string().trim().min(1, "Имя обязательно"),
});

const formSchemaToken = z.object({
  token: z.string().trim().min(1, "Ключ доступа обязателен"),
});

const formSchemaClientId = z.object({
  clientId: z.string().trim().min(1, "Номер кабинета обязателен"),
});

const schemaMap: Record<FieldNames, FieldSchema> = {
  name: formSchemaName,
  token: formSchemaToken,
  clientId: formSchemaClientId,
};

/* =======================
   3️⃣ ТИП ДАННЫХ ФОРМЫ
======================= */
type FormValues = {
  name: string;
  token: string;
  clientId: string;
};

/* =======================
   4️⃣ КОМПОНЕНТ
======================= */
export function ApiKeyForm({
  initialValue = "",
  id,
  field,
  placeholder,
  onSubmit,
  onCancel,
  hasError,
}: {
  initialValue?: string;
  id: string;
  field: FieldNames;
  placeholder: string;
  onSubmit: (id: string, key: FieldNames, value: string) => void;
  onCancel: () => void;
  hasError?: boolean;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);
  const isNewRecord = id === "new";

  const form = useForm<FormValues>({
    resolver: zodResolver(schemaMap[field]),
    defaultValues: {
      name: "",
      token: "",
      clientId: "",
      [field]: initialValue,
    },
  });

  const handleSubmit = useCallback(() => {
    const value = form.getValues()[field];

    if (value === initialValue) {
      if (!isNewRecord) onCancel();
      return;
    }

    if (isSubmitting) return;
    setIsSubmitting(true);

    form.trigger(field).then((isValid) => {
      if (isValid) {
        onSubmit(id, field, value || "");
      }
      setIsSubmitting(false);
      if (!isNewRecord) onCancel();
    });
  }, [
    form,
    field,
    id,
    onSubmit,
    onCancel,
    isSubmitting,
    initialValue,
    isNewRecord,
  ]);

  const handleChange = (value: string) => {
    form.setValue(field, value, { shouldValidate: true });

    if (isNewRecord) {
      form.trigger(field).then((isValid) => {
        if (isValid) {
          onSubmit(id, field, value || "");
        }
      });
    }
  };

  useEffect(() => {
    if (isNewRecord) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (formRef.current && !formRef.current.contains(event.target as Node)) {
        handleSubmit();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [handleSubmit, isNewRecord]);

  return (
    <div
      ref={formRef}
      className="absolute inset-0 flex w-full min-w-[98px] items-center"
    >
      <Form {...form}>
        <form
          className="flex w-full pr-8"
          autoComplete="off"
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
        >
          <FormField
            control={form.control}
            name={field}
            render={({ field: inputField, fieldState }) => (
              <FormItem className="w-full">
                <Input
                  {...inputField}
                  placeholder={placeholder}
                  className={`rounded-2xl ${
                    fieldState.error || hasError
                      ? "border-red-500 bg-red-50"
                      : "bg-gray-100"
                  }`}
                  onChange={(e) => {
                    inputField.onChange(e);
                    handleChange(e.target.value);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") onCancel();
                    if (e.key === "Enter") handleSubmit();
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
