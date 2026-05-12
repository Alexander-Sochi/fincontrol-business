"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import { SelectSearch } from "@/components/ui/select-search";
import { Form, FormField, FormItem } from "@/components/ui/form";
import DatePicker from "@/components/DatePicker/DatePicker";
import { AdditionalDataTransaction } from "@/types/types";
import {
  findNoDirectionId,
  NO_DIRECTION_LABEL,
  NO_DIRECTION_SENTINEL,
} from "@/lib/transaction";
import { getDdsSelectLabel, isSystemDdsItem } from "@/lib/ddsDirectorySystem";
import { cn } from "@/lib/utils";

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

const NULLABLE_SELECT_FIELDS = new Set<FieldNames>([
  "taxRateId",
  "contractorsId",
]);
const NULL_OPTION_LABEL = "—";

const formSchemaPaymentAmount = z.object({
  paymentAmount: z
    .union([
      z.number().min(0),
      z.string().transform((val) => {
        if (val === "") return 0;
        const num = Number(val);
        return Number.isNaN(num) ? 0 : num;
      }),
    ])
    .transform((val) => Number(val)),
});

const formSchemaWhatPayingFor = z.object({
  whatPayingFor: z
    .string()
    .max(255, "Максимальная длина 255 символов")
    .transform((val) => val.trim()),
});

const formSchemaComment = z.object({
  comment: z.string().max(500, "Максимальная длина 500 символов"),
});

const formSchemaDate = z.object({
  date: z.date({
    required_error: "Дата обязательна для заполнения",
  }),
});

type TextFormValues = {
  paymentAmount: number | string;
  whatPayingFor: string;
  comment: string;
};

const normalizeSelectValue = (
  field: FieldNames,
  initialValue?: string | number | null,
) => {
  if (
    initialValue === undefined ||
    initialValue === null ||
    initialValue === ""
  ) {
    return NULLABLE_SELECT_FIELDS.has(field) ? "NULL" : "";
  }

  return String(initialValue);
};

const buildSelectOptions = (
  field: FieldNames,
  additionalData?: Partial<AdditionalDataTransaction>,
) => {
  switch (field) {
    case "accountId":
      return (
        additionalData?.accounts?.map((account) => ({
          value: account.id,
          label: account.name,
        })) || []
      );
    case "ddsDirectoryId":
      return (
        additionalData?.ddsDirectory?.map((dds) => ({
          value: dds.id,
          label: getDdsSelectLabel(dds),
          disabled: isSystemDdsItem(dds),
        })) || []
      );
    case "directionsId":
      return findNoDirectionId(additionalData?.directions)
        ? additionalData?.directions?.map((direction) => ({
            value: direction.id,
            label: direction.name,
          })) || []
        : [
            { value: NO_DIRECTION_SENTINEL, label: NO_DIRECTION_LABEL },
            ...(
              additionalData?.directions?.map((direction) => ({
                value: direction.id,
                label: direction.name,
              })) || []
            ),
          ];
    case "taxRateId":
      return [
        { value: "NULL", label: NULL_OPTION_LABEL },
        ...(additionalData?.taxRate?.map((tax) => ({
          value: String(tax.id),
          label: `${tax.value}%`,
        })) || []),
      ];
    case "contractorsId":
      return [
        { value: "NULL", label: NULL_OPTION_LABEL },
        ...(additionalData?.contractors?.map((contractor) => ({
          value: contractor.id,
          label: contractor.name,
        })) || []),
      ];
    default:
      return [];
  }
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
  autoOpen = false,
  noAbsolute = false,
}: {
  initialValue?: string | number | null;
  id: string;
  field: FieldNames;
  placeholder: string;
  onSubmit: (
    id: string,
    key: FieldNames,
    value: string | number | null,
  ) => void;
  onCancel: () => void;
  hasError?: boolean;
  additionalData?: Partial<AdditionalDataTransaction>;
  autoOpen?: boolean;
  noAbsolute?: boolean;
}) {
  const fieldKey = field;
  const normalizedInitialValue = useMemo(
    () => normalizeSelectValue(fieldKey, initialValue),
    [fieldKey, initialValue],
  );
  const [value, setValue] = useState(normalizedInitialValue);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setValue(normalizedInitialValue);
  }, [normalizedInitialValue]);

  const options = useMemo(
    () => buildSelectOptions(fieldKey, additionalData),
    [additionalData, fieldKey],
  );

  const handleSubmit = useCallback(
    (nextValue: string = value) => {
      if (isSubmitting) return;

      if (nextValue === normalizedInitialValue) {
        onCancel();
        return;
      }

      if (!NULLABLE_SELECT_FIELDS.has(fieldKey) && nextValue.trim() === "") {
        onCancel();
        return;
      }

      setIsSubmitting(true);
      onSubmit(
        id,
        fieldKey,
        nextValue === "NULL" && NULLABLE_SELECT_FIELDS.has(fieldKey)
          ? null
          : nextValue,
      );
      setIsSubmitting(false);
      onCancel();
    },
    [
      fieldKey,
      id,
      isSubmitting,
      normalizedInitialValue,
      onCancel,
      onSubmit,
      value,
    ],
  );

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

  const containerClass = noAbsolute
    ? "flex w-full min-w-0 items-center"
    : "absolute inset-x-0 inset-y-1 z-20 flex w-full min-w-0 items-center";

  return (
    <div className={containerClass} ref={formRef}>
      <div className="w-full min-w-0 px-1">
        <SelectSearch
          options={options}
          value={value}
          autoOpen={autoOpen}
          onValueChange={(nextValue) => {
            setValue(nextValue);
            handleSubmit(nextValue);
          }}
          placeholder={placeholder}
          className={cn(
            "border-blue-200 bg-white shadow-[0_14px_30px_-24px_rgba(15,23,42,0.45)]",
            hasError && "border-red-500 bg-red-50",
          )}
          contentClassName="min-w-[18rem] max-w-[calc(100vw-2rem)]"
        />
      </div>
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
  noAbsolute = false,
}: {
  initialValue?: string | number;
  id: string;
  field: FieldNames;
  placeholder: string;
  onSubmit: (id: string, key: FieldNames, value: string | number) => void;
  onCancel: () => void;
  hasError?: boolean;
  additionalData?: Partial<AdditionalDataTransaction>;
  noAbsolute?: boolean;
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

  const form = useForm<TextFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      paymentAmount:
        initialValue !== undefined && initialValue !== null
          ? Number(initialValue)
          : "",
      whatPayingFor:
        fieldKey === "whatPayingFor" &&
        initialValue !== undefined &&
        initialValue !== null
          ? String(initialValue)
          : "",
      comment:
        fieldKey === "comment" &&
        initialValue !== undefined &&
        initialValue !== null
          ? String(initialValue)
          : "",
    },
    mode: "onChange",
  });

  const handleSubmit = useCallback(() => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    const formValue = form.getValues()[fieldKey as keyof TextFormValues];
    if (fieldKey === "paymentAmount") {
      const numValue = formValue === "" ? 0 : Number(formValue);
      if (!Number.isNaN(numValue) && numValue >= 0) {
        onSubmit(id, fieldKey, numValue);
      }
    } else if (fieldKey === "whatPayingFor") {
      onSubmit(id, fieldKey, String(formValue ?? "").trim());
    } else {
      onSubmit(id, fieldKey, String(formValue ?? ""));
    }
    setIsSubmitting(false);
    onCancel();
  }, [fieldKey, form, id, isSubmitting, onCancel, onSubmit]);

  const handleChange = (nextValue: string | number) => {
    if (fieldKey === "paymentAmount") {
      if (nextValue === "") {
        form.setValue("paymentAmount", "", { shouldValidate: true });
      } else {
        const numValue = Number(nextValue);
        if (!Number.isNaN(numValue)) {
          form.setValue("paymentAmount", numValue, { shouldValidate: true });
        }
      }
      return;
    }

    form.setValue(fieldKey as "whatPayingFor" | "comment", String(nextValue), {
      shouldValidate: true,
    });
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

  const containerClass = noAbsolute
    ? "flex w-full min-w-0 items-center"
    : "absolute inset-x-0 inset-y-1 z-20 flex w-full min-w-0 items-center";

  return (
    <div className={containerClass} ref={formRef}>
      <Form {...form}>
        <form
          className="w-full px-1"
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
          autoComplete="off"
        >
          <FormField
            control={form.control}
            name={fieldKey as keyof TextFormValues}
            render={({ field, fieldState }) => (
              <FormItem className="w-full">
                <Input
                  placeholder={placeholder}
                  required={false}
                  type={fieldKey === "paymentAmount" ? "number" : "text"}
                  inputMode={
                    fieldKey === "paymentAmount" ? "decimal" : undefined
                  }
                  className={cn(
                    "mt-0 h-10 min-h-[40px] rounded-2xl border-blue-200 bg-white px-3 py-2 text-[12px] leading-5 text-slate-800 shadow-[0_14px_30px_-24px_rgba(15,23,42,0.45)] placeholder:text-slate-400",
                    (fieldState.error || hasError) && "border-red-500 bg-red-50",
                  )}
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
  const form = useForm<z.infer<typeof formSchemaDate>>({
    resolver: zodResolver(formSchemaDate),
    defaultValues: {
      date:
        initialValue && initialValue !== null
          ? new Date(String(initialValue))
          : undefined,
    },
  });

  const initialIsoValue =
    initialValue && initialValue !== null
      ? new Date(String(initialValue)).toISOString()
      : null;

  const handleSubmit = (date: Date) => {
    const nextIsoValue = date.toISOString();

    if (nextIsoValue !== initialIsoValue) {
      onSubmit(id, field, nextIsoValue);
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
    ? "flex w-full items-center"
    : "absolute inset-x-0 inset-y-1 z-20 flex w-full items-center";

  return (
    <div className={containerClass} ref={formRef}>
      <Form {...form}>
        <form className="w-full px-1">
          <FormField
            control={form.control}
            name="date"
            render={({ field }) => (
              <FormItem className="w-full">
                <DatePicker
                  buttonClassName="h-10 w-full rounded-2xl border-blue-200 bg-white px-3 text-[12px] shadow-[0_14px_30px_-24px_rgba(15,23,42,0.45)] sm:w-full"
                  field={{
                    ...field,
                    onChange: (date: Date | null) => {
                      if (!date) {
                        field.onChange(null);
                        onCancel();
                        return;
                      }

                      const correctDate = new Date(date);

                      if (!fixMode) {
                        correctDate.setDate(correctDate.getDate() + 1);
                      }

                      field.onChange(correctDate);
                      handleSubmit(correctDate);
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
