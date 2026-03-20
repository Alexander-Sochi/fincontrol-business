"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import { SelectSearch } from "@/components/ui/select-search";
import { Form, FormField, FormItem } from "@/components/ui/form";
import DatePicker from "@/components/DatePicker/DatePicker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AdditionalDataTransaction } from "@/types/types";

export type FieldNames =
  | "paymentDate"
  | "accountId"
  | "periodOpu"
  | "ddsDirectoryId"
  | "paymentAmount"
  | "directionsId"
  | "taxRateId"
  | "whatPayingFor"
  | "comment"
  | "contractorsId";

const formSchemaPaymentAmount = z.object({
  paymentAmount: z
    .union([
      z.number().min(0),
      z.string().transform((val) => {
        if (val === "") return 0;
        const num = Number(val);
        return isNaN(num) ? 0 : num;
      }),
    ])
    .transform((val) => Number(val)),
});

const formSchemaWhatPayingFor = z.object({
  whatPayingFor: z
    .string()
    .min(1, "Поле обязательно для заполнения")
    .max(100, "Максимальная длина 100 символов")
    .transform((val) => val.trim()),
});

const formSchemaComment = z.object({
  comment: z.string().max(100, "Максимальная длина 100 символов").optional(),
});

const formSchemaDate = z.object({
  date: z.date({
    required_error: "Дата обязательна для заполнения",
  }),
});

const formSchemaSelect = z.object({
  value: z.string().min(1, "Обязательное поле"),
});

const formSchemaContractorsId = z.object({
  value: z
    .string()
    .nullable()
    .transform((val) => {
      return val;
    }),
});

type FormValues = {
  paymentDate: string;
  accountId: string;
  periodOpu: string;
  ddsDirectoryId: string;
  paymentAmount: number | string;
  directionsId: string;
  taxRateId: string;
  whatPayingFor: string;
  comment: string;
  contractorsId: string;
};

export function TransactionLogFormSelect({
  initialValue = "",
  id,
  field,
  placeholder,
  onSubmit,
  onCancel,
  hasError,
  additionalData,
}: {
  initialValue?: string | number;
  id: string;
  field: FieldNames;
  placeholder: string;
  onSubmit: (id: string, key: FieldNames, value: string | number) => void;
  onCancel: () => void;
  hasError?: boolean;
  additionalData?: Partial<AdditionalDataTransaction>;
}) {
  const fieldKey = field;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);

  const schema =
    fieldKey === "paymentDate" || fieldKey === "periodOpu"
      ? formSchemaDate
      : fieldKey === "contractorsId"
        ? formSchemaContractorsId
        : formSchemaSelect;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      [fieldKey]:
        fieldKey === "contractorsId"
          ? "NULL"
          : initialValue !== undefined || initialValue !== null
            ? String(initialValue)
            : "",
    },
    mode: "onChange",
  });

  const handleSubmit = useCallback(() => {
    if (form.getValues()[fieldKey] !== initialValue) {
      if (isSubmitting) return;
      setIsSubmitting(true);

      form.trigger(fieldKey).then((isValid) => {
        if (isValid) {
          const formValue = form.getValues()[fieldKey];
          if (fieldKey === "paymentAmount") {
            onSubmit(id, fieldKey, Number(formValue) || 0);
          } else if (fieldKey === "whatPayingFor") {
            const value = String(formValue).trim();
            if (value) {
              onSubmit(id, fieldKey, value);
            }
          } else {
            onSubmit(id, fieldKey, formValue || "");
          }
        }
        setIsSubmitting(false);
      });
    }
    onCancel();
  }, [form, fieldKey, id, onSubmit, onCancel, isSubmitting, initialValue]);

  const handleChange = (value: string | number) => {
    form.setValue(fieldKey, value, { shouldValidate: true });
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (formRef.current && !formRef.current.contains(event.target as Node)) {
        const isSelectContent = (event.target as Element)?.closest(
          '[role="listbox"]',
        );
        const isSelectItem = (event.target as Element)?.closest(
          '[role="option"]',
        );
        const isTableCellClick = (event.target as Element)?.closest("td");
        const currentTableCell = formRef.current.closest("td");

        if (
          isTableCellClick &&
          currentTableCell &&
          isTableCellClick === currentTableCell
        ) {
          return;
        }

        if (!isSelectContent && !isSelectItem) {
          handleSubmit();
        }
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [handleSubmit]);

  const renderSelect = () => {
    if (fieldKey === "ddsDirectoryId" || fieldKey === "directionsId") {
      const options =
        fieldKey === "ddsDirectoryId"
          ? additionalData?.ddsDirectory?.map((dds) => ({
              value: dds.id,
              label: dds.name,
            })) || []
          : additionalData?.directions?.map((direction) => ({
              value: direction.id,
              label: direction.name,
            })) || [];

      return (
        <SelectSearch
          options={options}
          value={form.getValues()[fieldKey]}
          onValueChange={(value) => {
            handleChange(value);
            handleSubmit();
          }}
          placeholder={placeholder}
          className={hasError ? "border-red-500 bg-red-50" : ""}
        />
      );
    }

    return (
      <Select
        onValueChange={(value) => {
          form.setValue(fieldKey, value);
          handleChange(value);
          handleSubmit();
        }}
        defaultValue={initialValue?.toString()}
      >
        <SelectTrigger
          className={`h-[45px] rounded-2xl ${hasError ? "border-red-500 bg-red-50" : ""}`}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {fieldKey === "accountId" &&
            additionalData?.accounts?.map((account) => (
              <SelectItem key={account.id} value={account.id}>
                {account.name}
              </SelectItem>
            ))}
          {fieldKey === "taxRateId" &&
            additionalData?.taxRate?.map((tax) => (
              <SelectItem key={tax.id} value={String(tax.id)}>
                {tax.value}%
              </SelectItem>
            ))}
          {fieldKey === "contractorsId" && (
            <>
              <SelectItem key="empty" value="NULL">
                —
              </SelectItem>
              {additionalData?.contractors?.map((contractor) => (
                <SelectItem key={contractor.id} value={contractor.id}>
                  {contractor.name}
                </SelectItem>
              ))}
            </>
          )}
        </SelectContent>
      </Select>
    );
  };

  return (
    <div
      className={`absolute inset-0 flex w-full min-w-0 flex-row items-center justify-start`}
      ref={formRef}
    >
      <Form {...form}>
        <form
          className="flex w-full flex-col items-start justify-start gap-[13px] pr-2"
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
          autoComplete="off"
        >
          <FormField
            control={form.control}
            name={fieldKey}
            render={() => (
              <FormItem className="w-full">{renderSelect()}</FormItem>
            )}
          />
        </form>
      </Form>
    </div>
  );
}

export function TransactionLogFormField({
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
  additionalData?: Partial<AdditionalDataTransaction>;
}) {
  const fieldKey = field;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);

  const schema =
    fieldKey === "paymentAmount"
      ? formSchemaPaymentAmount
      : fieldKey === "whatPayingFor"
        ? formSchemaWhatPayingFor
        : formSchemaComment;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      paymentAmount:
        initialValue !== undefined && initialValue !== null
          ? Number(initialValue)
          : "",
      [fieldKey]:
        initialValue !== undefined && initialValue !== null
          ? String(initialValue)
          : "",
    },
    mode: "onChange",
  });

  const handleSubmit = useCallback(() => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    const formValue = form.getValues()[fieldKey];
    if (fieldKey === "paymentAmount") {
      const numValue = formValue === "" ? 0 : Number(formValue);
      if (!isNaN(numValue) && numValue >= 0) {
        onSubmit(id, fieldKey, numValue);
      }
    } else if (fieldKey === "whatPayingFor") {
      const value = String(formValue).trim();
      if (value) {
        onSubmit(id, fieldKey, value);
      }
    } else {
      onSubmit(id, fieldKey, formValue || "");
    }
    setIsSubmitting(false);
    onCancel();
  }, [form, fieldKey, id, onSubmit, onCancel, isSubmitting]);

  const handleChange = (value: string | number) => {
    if (fieldKey === "paymentAmount") {
      if (value === "") {
        form.setValue(fieldKey, "", { shouldValidate: true });
      } else {
        const numValue = Number(value);
        if (!isNaN(numValue)) {
          form.setValue(fieldKey, numValue, { shouldValidate: true });
        }
      }
    } else {
      form.setValue(
        fieldKey as Exclude<FieldNames, "paymentAmount">,
        String(value),
        { shouldValidate: true },
      );
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (formRef.current && !formRef.current.contains(event.target as Node)) {
        const isTableCellClick = (event.target as Element)?.closest("td");
        const currentTableCell = formRef.current.closest("td");

        if (
          isTableCellClick &&
          currentTableCell &&
          isTableCellClick === currentTableCell
        ) {
          return;
        }

        handleSubmit();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [handleSubmit]);

  return (
    <div
      className={`absolute inset-0 flex w-full min-w-0 flex-row items-center justify-start`}
      ref={formRef}
    >
      <Form {...form}>
        <form
          className="flex w-full flex-col items-start justify-start gap-[13px] pr-2"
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
                  type={fieldKey === "paymentAmount" ? "number" : "text"}
                  className={`mt-0 h-full min-h-10 rounded-2xl px-2 py-0 text-base text-gray-800 sm:max-w-80 ${
                    fieldState.error || hasError
                      ? "border-red-500 bg-red-50"
                      : "bg-gray-100"
                  }`}
                  style={{ marginTop: "0" }}
                  {...field}
                  onChange={(e) => {
                    field.onChange(e.target.value);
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

export function TransactionLogFormDate({
  initialValue = "",
  id,
  field,
  onSubmit,
  onCancel,
  fixMode = false,
  noAbsolute = false,
}: {
  initialValue?: string | number | null;
  id: string;
  field: "paymentDate" | "periodOpu";
  onSubmit: (id: string, key: string, value: string | null) => void;
  onCancel: () => void;
  fixMode?: boolean;
  noAbsolute?: boolean;
}) {
  const schema = formSchemaDate;

  const form = useForm<z.infer<typeof formSchemaDate>>({
    resolver: zodResolver(schema),
    defaultValues: {
      date:
        initialValue && initialValue !== null
          ? new Date(String(initialValue))
          : undefined,
    },
  });

  const handleSubmit = (date: Date, initialDate: Date) => {
    if (
      date !== undefined &&
      initialDate !== undefined &&
      String(initialDate.toISOString()) !== initialValue
    ) {
      onSubmit(id, field, date.toISOString());
    }
    onCancel();
  };

  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (formRef.current && !formRef.current.contains(event.target as Node)) {
        const isDatePickerClick = (event.target as Element)?.closest(
          "[data-radix-popper-content-wrapper]",
        );
        const isCalendarNavClick = (event.target as Element)?.closest(
          ".rdp-nav_button",
        );
        const isTableCellClick = (event.target as Element)?.closest("td");
        const currentTableCell = formRef.current.closest("td");

        if (
          isTableCellClick &&
          currentTableCell &&
          isTableCellClick === currentTableCell
        ) {
          return;
        }

        if (!isDatePickerClick && !isCalendarNavClick) {
          onCancel();
        }
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [onCancel]);

  const containerClass = noAbsolute
    ? "flex flex-row w-full items-center justify-start"
    : "flex flex-row w-full items-center absolute inset-0 justify-start";

  return (
    <div className={containerClass} ref={formRef}>
      <Form {...form}>
        <form className="flex items-center justify-start gap-5">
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
                        onCancel(); // или просто return — смотри логику
                        return;
                      }

                      const correctDate = new Date(date);

                      if (!fixMode) {
                        correctDate.setDate(correctDate.getDate() + 1);
                      }

                      field.onChange(correctDate);
                      handleSubmit(correctDate, date);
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
