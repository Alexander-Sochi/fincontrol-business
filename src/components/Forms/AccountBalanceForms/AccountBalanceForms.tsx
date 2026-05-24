"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import DatePicker from "@/components/DatePicker/DatePicker";
import { Input } from "@/components/ui/input";
import { Form, FormField, FormItem } from "@/components/ui/form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

type FieldNames =
  | "name"
  | "correspondentAccount"
  | "accountNumber"
  | "bic"
  | "bankName"
  | "remainder";

const formSchemaName = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Наименование обязательно для заполнения")
    .max(50, "Наименование слишком длинное"),
});

const formSchemaBalanceDate = z.object({
  date: z.date({
    required_error: "Дата обязательна для заполнения",
  }),
});

const formSchemaAccountNumber = z.object({
  accountNumber: z
    .string()
    .trim()
    .refine((value) => value === "" || /^\d+$/.test(value), "Только цифры!"),
});

const formSchemaBIC = z.object({
  bic: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || /^\d{9}$/.test(value),
      "Длина БИК составляет 9 символов",
    ),
});

const formSchemaBankName = z.object({
  bankName: z.string().trim().max(30),
});

const formSchemaRemainder = z.object({
  remainder: z.union([
    z.number().int().min(0),
    z.string().refine(
      (value) => value === "" || (!isNaN(Number(value)) && Number(value) >= 0),
      {
        message: "Должно быть числом",
      },
    ),
  ]),
});

const formSchemaCorrespondentAccount = z.object({
  correspondentAccount: z
    .string()
    .trim()
    .refine((value) => value === "" || /^\d+$/.test(value), "Только цифры!"),
});

type FormValues = {
  name: string;
  correspondentAccount: string;
  accountNumber: string;
  bic: string;
  bankName: string;
  remainder: string | number;
};

export function AccountBalanceFormField({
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
  const numericFields = new Set<FieldNames>([
    "correspondentAccount",
    "bic",
    "accountNumber",
    "remainder",
  ]);

  const schema =
    fieldKey === "name"
      ? formSchemaName
      : fieldKey === "correspondentAccount"
        ? formSchemaCorrespondentAccount
        : fieldKey === "accountNumber"
          ? formSchemaAccountNumber
          : fieldKey === "bic"
            ? formSchemaBIC
            : fieldKey === "bankName"
              ? formSchemaBankName
              : formSchemaRemainder;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      correspondentAccount: "",
      accountNumber: "",
      bic: "",
      bankName: "",
      remainder:
        fieldKey === "remainder" && initialValue !== undefined
          ? String(initialValue)
          : "",
      [fieldKey]: initialValue !== undefined ? String(initialValue) : "",
    },
  });

  const handleSubmit = useCallback(async () => {
    const currentValue = form.getValues()[fieldKey];
    const normalizedInitialValue =
      initialValue === undefined || initialValue === null
        ? ""
        : String(initialValue);
    const hasValueChanged =
      fieldKey === "remainder"
        ? Number(currentValue || 0) !== Number(initialValue || 0)
        : String(currentValue ?? "") !== normalizedInitialValue;

    if (!hasValueChanged) {
      onCancel();
      return;
    }

    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);

    try {
      const isValid = await form.trigger(fieldKey);
      if (!isValid) {
        return;
      }

      const formValue = form.getValues()[fieldKey];
      if (fieldKey === "remainder") {
        const numericValue = Number(formValue);
        onSubmit(id, fieldKey, Number.isNaN(numericValue) ? 0 : numericValue);
      } else {
        onSubmit(id, fieldKey, String(formValue ?? ""));
      }

      onCancel();
    } finally {
      setIsSubmitting(false);
    }
  }, [fieldKey, form, id, initialValue, isSubmitting, onCancel, onSubmit]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (formRef.current && !formRef.current.contains(event.target as Node)) {
        void handleSubmit();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [handleSubmit]);

  const getMaxLength = (targetField: FieldNames): number => {
    switch (targetField) {
      case "accountNumber":
      case "correspondentAccount":
        return 20;
      case "bic":
        return 9;
      case "bankName":
        return 30;
      case "name":
      default:
        return 50;
    }
  };

  return (
    <div
      ref={formRef}
      className="absolute inset-0 flex w-full min-w-[98px] flex-row items-center justify-start"
    >
      <Form {...form}>
        <form
          className="flex w-full flex-col items-start justify-start gap-[13px] rounded-3xl pr-8"
          onSubmit={(event) => {
            event.preventDefault();
            void handleSubmit();
          }}
          autoComplete="off"
        >
          <FormField
            control={form.control}
            name={fieldKey}
            render={({ field: formField, fieldState }) => (
              <FormItem className="w-full">
                <Input
                  {...formField}
                  placeholder={placeholder}
                  required={fieldKey === "name"}
                  type="text"
                  maxLength={getMaxLength(fieldKey)}
                  pattern={
                    numericFields.has(fieldKey)
                      ? "^[0-9]*$"
                      : undefined
                  }
                  inputMode={
                    numericFields.has(fieldKey) ? "numeric" : "text"
                  }
                  className={`mt-0 h-full min-h-10 rounded-2xl px-2 py-0 text-base text-gray-800 sm:max-w-80 ${
                    fieldState.error || hasError
                      ? "border-red-500 bg-red-50"
                      : "bg-gray-100"
                  }`}
                  style={{ marginTop: "0" }}
                  onChange={(event) => {
                    formField.onChange(event);
                    form.setValue(fieldKey, event.target.value, {
                      shouldValidate: true,
                    });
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

export function AccountBalanceFormDate({
  initialValue = "",
  id,
  onSubmit,
  onCancel,
}: {
  initialValue?: string | number;
  id: string;
  onSubmit: (id: string, key: string, value: string) => void;
  onCancel: () => void;
  fixMode?: boolean;
}) {
  const parsedInitialDate = initialValue ? new Date(String(initialValue)) : null;

  const form = useForm<z.infer<typeof formSchemaBalanceDate>>({
    resolver: zodResolver(formSchemaBalanceDate),
    defaultValues: {
      date:
        parsedInitialDate && !Number.isNaN(parsedInitialDate.getTime())
          ? parsedInitialDate
          : undefined,
    },
  });

  const initialDateValue =
    initialValue === undefined || initialValue === null
      ? ""
      : String(initialValue).slice(0, 10);

  const handleSubmit = useCallback(
    (date: Date | null) => {
      if (!date) {
        onCancel();
        return;
      }

      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      const dateString = `${year}-${month}-${day}`;

      if (dateString !== initialDateValue) {
        onSubmit(id, "balanceDate", dateString);
      }

      onCancel();
    },
    [id, initialDateValue, onCancel, onSubmit],
  );

  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (formRef.current && !formRef.current.contains(event.target as Node)) {
        const isDatePickerClick = (event.target as Element)?.closest(
          "[data-radix-popper-content-wrapper]",
        );
        if (!isDatePickerClick) {
          onCancel();
        }
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [onCancel]);

  return (
    <div
      className="absolute inset-0 flex w-full flex-row items-center justify-start"
      ref={formRef}
    >
      <Form {...form}>
        <form
          className="flex items-center justify-start gap-5"
          onSubmit={(event) => event.preventDefault()}
        >
          <FormField
            control={form.control}
            name="date"
            render={({ field }) => (
              <FormItem className="flex items-center justify-start gap-2">
                <DatePicker
                  field={{
                    ...field,
                    onChange: (date: Date | null) => {
                      if (!date) {
                        field.onChange(null);
                        return;
                      }

                      field.onChange(date);
                      handleSubmit(date);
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
