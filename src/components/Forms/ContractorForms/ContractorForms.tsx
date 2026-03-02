"use client";

import { Form, FormField, FormItem } from "@/components/ui/form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import React, { useEffect, useRef, useState, useCallback } from 'react';

type FieldNames = "name" | "fullName" | "contactPerson" | "email" | "comment" | "inn" | "kpp" | "ogrn" | "juridicalAddress" | "withNds" | "okved";

const formSchemaName = z.object({
  name: z.string().trim(),
});

const formSchemaFullName = z.object({
  fullName: z.string().trim(),
});

const formSchemaContactPerson = z.object({
  contactPerson: z.string().trim(),
});

const formSchemaEmail = z.object({
  email: z.string().trim(),
});

const formSchemaInn = z.object({
  inn: z.string().trim(),
});

const formSchemaKpp = z.object({
  kpp: z.string().trim(),
});

const formSchemaOgrn = z.object({
  ogrn: z.string().trim(),
});

const formSchemaOkved = z.object({
  okved: z.string().trim(),
});

const formSchemaJuridicalAddress = z.object({
  juridicalAddress: z.string().trim(),
});

type FormValues = {
  name: string;
  fullName: string;
  contactPerson: string;
  email: string;
  comment: string;
  inn: string;
  kpp: string;
  ogrn: string;
  okved: string;
  juridicalAddress: string;
  withNds: boolean;
};

export function ContractorFormField({
  initialValue = "",
  id,
  field,
  placeholder,
  onSubmit,
  onCancel,
  hasError,
}: {
  initialValue?: string | null;
  id: string;
  field: Exclude<FieldNames, "withNds">;
  placeholder: string;
  onSubmit: (id: string, key: string, value: string) => void;
  onCancel: () => void;
  hasError?: boolean;
}) {
  const fieldKey = field;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);
  const numbersFieldKeys = ["inn", "kpp", "ogrn", "okved"];

  const schema =
    fieldKey === "name" ? formSchemaName :
    fieldKey === "fullName" ? formSchemaFullName :
    fieldKey === "contactPerson" ? formSchemaContactPerson :
    fieldKey === "email" ? formSchemaEmail :
    fieldKey === "inn" ? formSchemaInn :
    fieldKey === "kpp" ? formSchemaKpp :
    fieldKey === "ogrn" ? formSchemaOgrn :
    fieldKey === "okved" ? formSchemaOkved :
    fieldKey === "juridicalAddress" ? formSchemaJuridicalAddress :
    z.object({ [fieldKey]: z.string() });

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      fullName: "",
      contactPerson: "",
      email: "",
      comment: "",
      inn: "",
      kpp: "",
      ogrn: "",
      okved: "",
      juridicalAddress: "",
      withNds: false,
      [fieldKey]: initialValue === null ? "" : initialValue || "",
    },
  });

  const handleSubmit = useCallback(() => {
    if (form.getValues()[fieldKey] !== initialValue) {
      if (isSubmitting) return;
      setIsSubmitting(true);
      
      form.trigger(fieldKey).then((isValid) => {
        if (isValid) {
          const formValue = form.getValues()[fieldKey];
          onSubmit(id, fieldKey, formValue || "");
        }
        setIsSubmitting(false);
      });
    }
    onCancel();
  }, [form, fieldKey, id, onSubmit, onCancel, isSubmitting, initialValue]);

  const handleChange = (value: string) => {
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

  return (
    <div className="flex flex-row w-full items-center absolute inset-0 justify-start min-w-[98px]" ref={formRef}>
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
                  type={numbersFieldKeys.includes(fieldKey) ? "number" : "text"}
                  className={`mt-0 h-full min-h-10 rounded-2xl px-2 py-0 text-base text-gray-800 sm:max-w-80 ${
                    fieldState.error || hasError ? 'border-red-500 bg-red-50' : 'bg-gray-100'
                  }`}
                  style={{ marginTop: "0" }}
                  {...field}
                  onChange={(e) => {
                    field.onChange(e);
                    handleChange(e.target.value);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      onCancel();
                    } else if (e.key === "Enter") {
                      handleSubmit();
                    }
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

export function ContractorFormSelect({
  initialValue,
  id,
  onSubmit,
  onCancel,
}: {
  initialValue: boolean;
  id: string;
  onSubmit: (id: string, key: string, value: boolean) => void;
  onCancel: () => void;
}) {
  const selectRef = useRef<HTMLDivElement>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentValue, setCurrentValue] = useState(initialValue);
  const [hasChanges, setHasChanges] = useState(false);

  const handleSubmit = useCallback((value: boolean) => {
    if (value !== initialValue && !isSubmitting) {
      setIsSubmitting(true);
      onSubmit(id, "withNds", value);
      setIsSubmitting(false);
      setHasChanges(false);
    }
    onCancel();
  }, [id, onSubmit, onCancel, isSubmitting, initialValue]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (selectRef.current && !selectRef.current.contains(event.target as Node)) {
        const isSelectClick = (event.target as Element)?.closest('[data-radix-select-content]');
        if (!isSelectClick && hasChanges) {
          handleSubmit(currentValue);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [handleSubmit, currentValue, hasChanges]);

  return (
    <div className="flex flex-row w-full items-center absolute inset-0 justify-start min-w-[98px]" ref={selectRef}>
      <Select
        value={currentValue ? "true" : "false"}
        onValueChange={(value) => {
          const boolValue = value === "true";
          setCurrentValue(boolValue);
          setHasChanges(true);
        }}
      >
        <SelectTrigger className="mt-0 h-full min-h-10 rounded-2xl px-2 py-0 text-base text-gray-800 sm:max-w-80 bg-gray-100">
          <SelectValue>{currentValue ? "Да" : "Нет"}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="true">Да</SelectItem>
          <SelectItem value="false">Нет</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
} 