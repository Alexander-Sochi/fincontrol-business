"use client";

import { Form, FormField, FormItem } from "@/components/ui/form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import React, {useRef, useState, useCallback } from "react";

export type FieldNames = "name" | "value" | "periodStart" | "periodEnd";
// type TaxRateFormSubmit = (
//   id: string,
//   field: keyof TaxRateData,
//   value: string | number | Date
// ) => void;

type FormValues = {
  name: string;
  value: number;
  periodStart?: string;
  periodEnd?: string;
};

/* -------------------- SCHEMAS -------------------- */

const nameSchema = z.object({
  name: z.string().trim().min(1, "Обязательное поле").max(50),
});

const valueSchema = z.object({
  value: z.union([
    z.number().min(0),
    z.string().refine(
      (v) => v === "" || (!isNaN(Number(v)) && Number(v) >= 0),
      { message: "Неотрицательное число" }
    ),
  ]),
});

/* -------------------- DATE UTILS -------------------- */

const dateToIso = (value?: string) => {
  if (!value) return "";
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) {
    const y = Number(m[1]);
    const mon = Number(m[2]) - 1;
    const d = Number(m[3]);
    return new Date(Date.UTC(y, mon, d)).toISOString();
  }
  const parsed = Date.parse(value);
  return isNaN(parsed) ? "" : new Date(parsed).toISOString();
};

const isoToDate = (value?: string) => {
  if (!value) return "";
  return value.split("T")[0];
};

/* -------------------- COMPONENT -------------------- */

export function TaxRateForm({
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
  const formRef = useRef<HTMLDivElement>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isDateField = field === "periodStart" || field === "periodEnd";

  /* ---------- resolver ---------- */

  const resolver =
    field === "name"
      ? zodResolver(nameSchema)
      : field === "value"
      ? zodResolver(valueSchema)
      : undefined;

  const defaultValues = {
    [field]:
      field === "value"
        ? Number(initialValue) || 0
        : isDateField
        ? isoToDate(String(initialValue))
        : String(initialValue ?? ""),
  } as Partial<FormValues>;

  const form = useForm<FormValues>({
    resolver,
    defaultValues,
  });

  /* ---------- submit ---------- */

  const handleSubmit = useCallback(async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    if (!isDateField) {
      const valid = await form.trigger(field as keyof FormValues);
      if (!valid) {
        setIsSubmitting(false);
        return;
      }
    }

    const value = form.getValues()[field as keyof FormValues];

    if (field === "value") {
      onSubmit(id, field, Number(value) || 0);
    } else if (isDateField) {
      onSubmit(id, field, dateToIso(String(value)));
    } else {
      onSubmit(id, field, String(value));
    }

    setIsSubmitting(false);
    onCancel();
  }, [form, field, id, onSubmit, onCancel, isSubmitting, isDateField]);



  /* -------------------- RENDER -------------------- */

  return (
    <div ref={formRef} className="relative w-full">
      <Form {...form}>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
        >
          <FormField
            control={form.control}
            name={field as keyof FormValues}
            render={({ field: f, fieldState }) => {
              const hasFieldError =
                !isDateField && (fieldState.error || hasError);

              return (
                <FormItem>
                  <Input
                    placeholder={placeholder}
                    type={
                      field === "value"
                        ? "number"
                        : isDateField
                        ? "date"
                        : "text"
                    }
                    value={
                      isDateField
                        ? isoToDate(String(f.value ?? ""))
                        : f.value ?? ""
                    }
                    onChange={(e) => f.onChange(e.target.value)}
                    onBlur={() => handleSubmit()}
                    className={`
                      h-12 px-4 text-base rounded-xl
                      bg-white
                      border
                      transition-all duration-150
                      placeholder:text-slate-400
                      focus:outline-none
                      focus:ring-2 focus:ring-blue-500/30
                      focus:border-blue-500
                      ${hasFieldError
                        ? "border-red-400 focus:ring-red-400/30"
                        : "border-slate-300 hover:border-slate-400"}
                    `}
                  />
                </FormItem>
              );
            }}
          />
        </form>
      </Form>
    </div>
  );
}
