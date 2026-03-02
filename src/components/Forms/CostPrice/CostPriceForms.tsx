"use client";
import { Form, FormField, FormItem } from "@/components/ui/form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { CostPriceFieldNames } from "@/types/types";

type FieldNames = "costPriceAmount";

const formSchemaCostPrice = z.object({
  costPriceAmount: z.number().int().min(0, { message: "Число должно быть неотрицательным" }),
});

type FormValues = {
  costPriceAmount: number;
};

const getSchemaByField = (field: CostPriceFieldNames) => {
  switch (field) {
    case "costPriceAmount":
      return formSchemaCostPrice;
    default:
      throw new Error(`Unknown field: ${field}`);
  }
};

export function CostPriceFormField(
  {
    initialValue = 0, 
    guid,
    field,
    placeholder,
    onSubmit,
    onCancel,
    hasError,
  }: {
    initialValue?: number; 
    guid: string;
    field: FieldNames;
    placeholder: string;
    onSubmit: (guid: string, key: FieldNames, value: number) => void;
    onCancel: () => void;
    hasError?: boolean;
  }) {
  const fieldKey = field;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);

  const schema = getSchemaByField(fieldKey);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      [fieldKey]: initialValue, 
    },
  });

  const handleSubmit = useCallback(async () => {
    const currentValue = form.getValues()[fieldKey];

    if (currentValue !== initialValue && !isSubmitting) {
      setIsSubmitting(true);
      
      try {
        await onSubmit(guid, fieldKey, currentValue); 
      } catch (error) {
        console.error("Ошибка при отправке:", error);
      } finally {
        setIsSubmitting(false);
      }
    }
    
    onCancel();
  }, [form, fieldKey, guid, onSubmit, onCancel, isSubmitting, initialValue]);

  const handleChange = (value: string) => {
    const numericValue = Number(value); 
    if (!isNaN(numericValue)) {
      form.setValue(fieldKey, numericValue, { shouldValidate: true });
    }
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

  return (
    <div className="flex flex-row w-full  inset-0 justify-start min-w-[98px]" ref={formRef}>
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
                  type="number"
                  className={`mt-0 h-full min-h-10 rounded-2xl px-2 py-0 text-base text-gray-800 sm:max-w-80 ${
                    fieldState.error || hasError ? 'border-red-500 bg-red-50' : 'bg-gray-100'
                  }`}
                  style={{ marginTop: "0" }}
                  {...field}
                  onChange={(e) => {
                    const value = e.target.value; 
                    handleChange(value); 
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
