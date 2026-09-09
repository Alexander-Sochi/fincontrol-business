"use client";

import { type ReactNode, useMemo, useState } from "react";
import {
  CalendarDays,
  FilePenLine,
  FolderTree,
  Landmark,
  MessageSquareText,
  Scale,
} from "lucide-react";

import DatePicker from "@/components/DatePicker/DatePicker";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { SelectSearch } from "@/components/ui/select-search";
import {
  findNoDirectionId,
  NO_DIRECTION_LABEL,
  NO_DIRECTION_SENTINEL,
} from "@/lib/transaction";
import { getDdsSelectLabel, isSystemDdsItem } from "@/lib/ddsDirectorySystem";
import { cn, formatCurrency } from "@/lib/utils";
import type {
  AdditionalDataTransaction,
  TransactionLogDataModifyState,
} from "@/types/types";

interface TransactionEditModalProps {
  isOpen: boolean;
  mode?: "edit" | "create";
  transaction?: TransactionLogDataModifyState | null;
  additionalData: Partial<AdditionalDataTransaction>;
  isSaving?: boolean;
  onClose: () => void;
  onSave?: (
    id: string,
    editedFields: Record<string, string | number | null>,
  ) => Promise<void> | void;
  onCreate?: (
    createdFields: Record<string, string | number | null>,
  ) => Promise<void> | void;
}

type EditValues = {
  paymentDate: Date | null;
  accountId: string;
  ddsDirectoryId: string;
  directionsId: string;
  periodOpu: Date | null;
  usePeriodOpu: boolean;
  paymentAmount: string;
  taxRateId: string;
  contractorsId: string;
  whatPayingFor: string;
  comment: string;
};

type EditErrors = Partial<Record<keyof EditValues, string>>;

const NULL_SELECT_VALUE = "NULL";

const SURFACE_INPUT_CLASS =
  "h-9 rounded-lg border-slate-200 bg-white px-2.5 text-[11px] font-medium text-black shadow-[0_12px_24px_-24px_rgba(15,23,42,0.35)] placeholder:text-black/35 max-[1366px]:h-8 max-[1366px]:rounded-[10px] max-[1366px]:px-2 min-[1920px]:h-11 min-[1920px]:rounded-2xl min-[1920px]:px-3.5";

const TEXTAREA_CLASS =
  "min-h-[72px] w-full resize-none rounded-[16px] border border-slate-200 bg-white px-2.5 py-2 text-[11px] leading-4 text-black shadow-[0_12px_24px_-24px_rgba(15,23,42,0.35)] outline-none transition-colors placeholder:text-black/35 focus:border-blue-300 max-[1366px]:min-h-[60px] max-[1366px]:rounded-[14px] max-[1366px]:px-2 max-[1366px]:py-1.5 min-[1920px]:min-h-[104px] min-[1920px]:rounded-[20px] min-[1920px]:px-3.5 min-[1920px]:py-3";

function createDefaultInitialValues(): EditValues {
  const now = new Date();

  return {
    paymentDate: now,
    accountId: "",
    ddsDirectoryId: "",
    directionsId: "",
    periodOpu: now,
    usePeriodOpu: true,
    paymentAmount: "",
    taxRateId: NULL_SELECT_VALUE,
    contractorsId: NULL_SELECT_VALUE,
    whatPayingFor: "",
    comment: "",
  };
}

function SectionCard({
  icon,
  title,
  description,
  children,
  accent = "blue",
}: {
  icon: ReactNode;
  title: string;
  description: string;
  children: ReactNode;
  accent?: "blue" | "emerald" | "amber" | "slate";
}) {
  const palette = {
    blue: {
      wrap:
        "border-blue-100/80 bg-[linear-gradient(180deg,rgba(255,255,255,1),rgba(248,251,255,1))]",
      icon: "bg-blue-50 text-blue-700",
      text: "text-blue-700",
    },
    emerald: {
      wrap:
        "border-emerald-100/80 bg-[linear-gradient(180deg,rgba(255,255,255,1),rgba(247,253,250,1))]",
      icon: "bg-emerald-50 text-emerald-700",
      text: "text-emerald-700",
    },
    amber: {
      wrap:
        "border-amber-100/80 bg-[linear-gradient(180deg,rgba(255,255,255,1),rgba(255,251,235,0.6))]",
      icon: "bg-amber-50 text-amber-700",
      text: "text-amber-700",
    },
    slate: {
      wrap:
        "border-slate-200/80 bg-[linear-gradient(180deg,rgba(255,255,255,1),rgba(248,250,252,1))]",
      icon: "bg-slate-100 text-slate-700",
      text: "text-slate-600",
    },
  }[accent];

  return (
    <section
      className={cn(
        "rounded-[20px] border p-2.5 shadow-[0_20px_54px_-42px_rgba(15,23,42,0.32)] max-[1366px]:rounded-[18px] max-[1366px]:p-2 min-[1920px]:rounded-[24px] min-[1920px]:p-4",
        palette.wrap,
      )}
    >
      <div className="mb-2.5 flex items-start gap-2 max-[1366px]:mb-2 max-[1366px]:gap-1.5 min-[1920px]:mb-4 min-[1920px]:gap-3">
        <div
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg max-[1366px]:h-7 max-[1366px]:w-7 max-[1366px]:rounded-[10px] min-[1920px]:h-10 min-[1920px]:w-10 min-[1920px]:rounded-2xl",
            palette.icon,
          )}
        >
          {icon}
        </div>
        <div>
          <h3 className="text-[13px] font-bold tracking-tight text-black max-[1366px]:text-[12px] min-[1920px]:text-[14px]">
            {title}
          </h3>
          <p
            className={cn(
              "mt-0.5 text-[10px] leading-4 max-[1366px]:leading-3.5 min-[1920px]:mt-1 min-[1920px]:text-[12px] min-[1920px]:leading-5",
              palette.text,
            )}
          >
            {description}
          </p>
        </div>
      </div>
      {children}
    </section>
  );
}

function FieldSurface({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-[16px] border border-slate-200/90 bg-white/88 p-2 shadow-[0_12px_28px_-28px_rgba(15,23,42,0.28)] max-[1366px]:rounded-[14px] max-[1366px]:p-1.5 min-[1920px]:rounded-[20px] min-[1920px]:p-3">
      <div className="mb-1.5 min-h-[30px] max-[1366px]:mb-1 max-[1366px]:min-h-[26px] min-[1920px]:mb-2.5 min-[1920px]:min-h-[40px]">
        <div className="flex items-start justify-between gap-2">
          <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-black/70 max-[1366px]:text-[9px] min-[1920px]:text-[11px]">
            {label}
          </div>
          {error ? (
            <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700">
              {error}
            </span>
          ) : null}
        </div>
        {hint ? (
          <div className="mt-1 text-[10px] leading-4 text-black/55 max-[1366px]:mt-0.5 max-[1366px]:text-[9px]">
            {hint}
          </div>
        ) : null}
      </div>
      {children}
    </div>
  );
}

const getInitialValues = (
  transaction: TransactionLogDataModifyState | null | undefined,
): EditValues => {
  if (!transaction) {
    return createDefaultInitialValues();
  }

  return {
    paymentDate: transaction.paymentDate ? new Date(transaction.paymentDate) : null,
    accountId: transaction.accountId ?? "",
    ddsDirectoryId: transaction.ddsDirectoryId ?? "",
    directionsId: transaction.directionsId ?? "",
    periodOpu: transaction.periodOpu ? new Date(transaction.periodOpu) : null,
    usePeriodOpu: transaction.periodOpu !== null,
    paymentAmount: String(transaction.paymentAmount ?? 0),
    taxRateId: transaction.taxRateId ?? NULL_SELECT_VALUE,
    contractorsId: transaction.contractorsId ?? NULL_SELECT_VALUE,
    whatPayingFor: transaction.whatPayingFor ?? "",
    comment: transaction.comment ?? "",
  };
};

const buildOriginalSnapshot = (
  transaction: TransactionLogDataModifyState | null | undefined,
) => {
  if (!transaction) {
    return null;
  }

  return {
    paymentDate: transaction.paymentDate,
    accountId: transaction.accountId,
    ddsDirectoryId: transaction.ddsDirectoryId,
    directionsId: transaction.directionsId,
    periodOpu: transaction.periodOpu,
    paymentAmount: Number(transaction.paymentAmount),
    taxRateId: transaction.taxRateId,
    contractorsId: transaction.contractorsId,
    whatPayingFor: transaction.whatPayingFor ?? "",
    comment: transaction.comment ?? "",
  };
};

export default function TransactionEditModal({
  isOpen,
  mode,
  transaction,
  additionalData,
  isSaving = false,
  onClose,
  onSave,
  onCreate,
}: TransactionEditModalProps) {
  const resolvedMode = mode ?? (transaction ? "edit" : "create");
  const [values, setValues] = useState<EditValues>(() =>
    getInitialValues(transaction),
  );
  const [errors, setErrors] = useState<EditErrors>({});

  const accountOptions = useMemo(
    () =>
      additionalData.accounts?.map((account) => ({
        value: account.id,
        label: account.name,
      })) ?? [],
    [additionalData.accounts],
  );

  const ddsOptions = useMemo(
    () =>
      additionalData.ddsDirectory?.map((item) => ({
        value: item.id,
        label: getDdsSelectLabel(item),
        disabled: isSystemDdsItem(item),
      })) ?? [],
    [additionalData.ddsDirectory],
  );

  const directionOptions = useMemo(() => {
    const options =
      additionalData.directions?.map((direction) => ({
        value: direction.id,
        label: direction.name,
      })) ?? [];

    return findNoDirectionId(additionalData.directions)
      ? options
      : [{ value: NO_DIRECTION_SENTINEL, label: NO_DIRECTION_LABEL }, ...options];
  }, [additionalData.directions]);

  const taxRateOptions = useMemo(
    () => [
      { value: NULL_SELECT_VALUE, label: "Без ставки" },
      ...(additionalData.taxRate?.map((tax) => ({
        value: String(tax.id),
        label: `${tax.value}%`,
      })) ?? []),
    ],
    [additionalData.taxRate],
  );

  const contractorOptions = useMemo(
    () => [
      { value: NULL_SELECT_VALUE, label: "Без контрагента" },
      ...(additionalData.contractors?.map((contractor) => ({
        value: contractor.id,
        label: contractor.name,
      })) ?? []),
    ],
    [additionalData.contractors],
  );

  const originalSnapshot = useMemo(
    () => buildOriginalSnapshot(transaction),
    [transaction],
  );

  const normalizedDraft = useMemo(
    () => ({
      paymentDate: values.paymentDate ? values.paymentDate.toISOString() : null,
      accountId: values.accountId.trim(),
      ddsDirectoryId: values.ddsDirectoryId.trim(),
      directionsId: values.directionsId.trim(),
      periodOpu:
        values.usePeriodOpu && values.periodOpu
          ? values.periodOpu.toISOString()
          : null,
      paymentAmount:
        values.paymentAmount.trim() === "" ? null : Number(values.paymentAmount),
      taxRateId:
        values.taxRateId === NULL_SELECT_VALUE ? null : values.taxRateId,
      contractorsId:
        values.contractorsId === NULL_SELECT_VALUE ? null : values.contractorsId,
      whatPayingFor: values.whatPayingFor.trim(),
      comment: values.comment,
    }),
    [values],
  );

  const hasChanges = useMemo(() => {
    if (resolvedMode === "create") {
      return Boolean(
        values.accountId.trim() ||
          values.ddsDirectoryId.trim() ||
          values.paymentAmount.trim() ||
          values.whatPayingFor.trim() ||
          values.comment.trim(),
      );
    }

    if (!originalSnapshot) {
      return false;
    }

    return (
      normalizedDraft.paymentDate !== originalSnapshot.paymentDate ||
      normalizedDraft.accountId !== originalSnapshot.accountId ||
      normalizedDraft.ddsDirectoryId !== originalSnapshot.ddsDirectoryId ||
      normalizedDraft.directionsId !== originalSnapshot.directionsId ||
      normalizedDraft.periodOpu !== originalSnapshot.periodOpu ||
      normalizedDraft.paymentAmount !== originalSnapshot.paymentAmount ||
      normalizedDraft.taxRateId !== originalSnapshot.taxRateId ||
      normalizedDraft.contractorsId !== originalSnapshot.contractorsId ||
      normalizedDraft.whatPayingFor !== originalSnapshot.whatPayingFor ||
      normalizedDraft.comment !== originalSnapshot.comment
    );
  }, [normalizedDraft, originalSnapshot, resolvedMode, values]);

  const amountPreview = useMemo(() => {
    const amount = Number(values.paymentAmount);
    return Number.isFinite(amount) ? formatCurrency(amount) : "0";
  }, [values.paymentAmount]);

  const handleValueChange = <K extends keyof EditValues>(
    key: K,
    value: EditValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) {
        return prev;
      }

      const nextErrors = { ...prev };
      delete nextErrors[key];
      return nextErrors;
    });
  };

  const validate = () => {
    const nextErrors: EditErrors = {};

    if (!values.paymentDate) {
      nextErrors.paymentDate = "Укажите дату";
    }

    if (!values.accountId.trim()) {
      nextErrors.accountId = "Выберите счет";
    }

    if (!values.ddsDirectoryId.trim()) {
      nextErrors.ddsDirectoryId = "Выберите статью";
    }

    if (values.usePeriodOpu && !values.periodOpu) {
      nextErrors.periodOpu = "Укажите период";
    }

    if (values.paymentAmount.trim() === "") {
      nextErrors.paymentAmount = "Введите сумму";
    } else {
      const parsedAmount = Number(values.paymentAmount);
      if (!Number.isFinite(parsedAmount) || parsedAmount < 0) {
        nextErrors.paymentAmount = "Проверьте сумму";
      }
    }

    if (values.whatPayingFor.length > 255) {
      nextErrors.whatPayingFor = "До 255 симв.";
    }

    if (values.comment.length > 500) {
      nextErrors.comment = "До 500 симв.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (isSaving || !validate()) {
      return;
    }

    if (resolvedMode === "create") {
      await onCreate?.({
        paymentDate: normalizedDraft.paymentDate,
        accountId: normalizedDraft.accountId,
        ddsDirectoryId: normalizedDraft.ddsDirectoryId,
        directionsId: normalizedDraft.directionsId,
        periodOpu: normalizedDraft.periodOpu,
        paymentAmount: normalizedDraft.paymentAmount ?? 0,
        taxRateId: normalizedDraft.taxRateId,
        contractorsId: normalizedDraft.contractorsId,
        whatPayingFor: normalizedDraft.whatPayingFor || null,
        comment: normalizedDraft.comment.trim() ? normalizedDraft.comment : null,
      });
      return;
    }

    if (!transaction || !originalSnapshot || !onSave) {
      return;
    }

    const editedFields: Record<string, string | number | null> = {};

    if (normalizedDraft.paymentDate !== originalSnapshot.paymentDate) {
      editedFields.paymentDate = normalizedDraft.paymentDate;
    }

    if (normalizedDraft.accountId !== originalSnapshot.accountId) {
      editedFields.accountId = normalizedDraft.accountId;
    }

    if (normalizedDraft.ddsDirectoryId !== originalSnapshot.ddsDirectoryId) {
      editedFields.ddsDirectoryId = normalizedDraft.ddsDirectoryId;
    }

    if (normalizedDraft.directionsId !== originalSnapshot.directionsId) {
      editedFields.directionsId = normalizedDraft.directionsId;
    }

    if (normalizedDraft.periodOpu !== originalSnapshot.periodOpu) {
      editedFields.periodOpu = normalizedDraft.periodOpu;
    }

    if (normalizedDraft.paymentAmount !== originalSnapshot.paymentAmount) {
      editedFields.paymentAmount = normalizedDraft.paymentAmount;
    }

    if (normalizedDraft.taxRateId !== originalSnapshot.taxRateId) {
      editedFields.taxRateId = normalizedDraft.taxRateId;
    }

    if (normalizedDraft.contractorsId !== originalSnapshot.contractorsId) {
      editedFields.contractorsId = normalizedDraft.contractorsId;
    }

    if (normalizedDraft.whatPayingFor !== originalSnapshot.whatPayingFor) {
      editedFields.whatPayingFor = normalizedDraft.whatPayingFor;
    }

    if (normalizedDraft.comment !== originalSnapshot.comment) {
      editedFields.comment = normalizedDraft.comment;
    }

    if (Object.keys(editedFields).length === 0) {
      onClose();
      return;
    }

    await onSave(transaction.id, editedFields);
  };

  if (resolvedMode === "edit" && !transaction) {
    return null;
  }

  const isCreateMode = resolvedMode === "create";

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => !open && !isSaving && onClose()}
    >
      <DialogContent className="flex w-[min(calc(100%-1rem),1040px)] max-h-[90vh] max-w-none flex-col gap-0 overflow-hidden rounded-[24px] border border-slate-200/80 bg-[#f5f7fb] p-0 shadow-[0_42px_120px_-42px_rgba(15,23,42,0.4)] max-[1440px]:max-h-[88vh] max-[1366px]:w-[min(calc(100%-1rem),960px)] max-[1366px]:max-h-[86vh] max-[1366px]:rounded-[20px] min-[1920px]:w-[min(92vw,1120px)] min-[1920px]:rounded-[30px]">
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[24px] max-[1366px]:rounded-[20px] min-[1920px]:rounded-[30px]">
          <div className="relative shrink-0 border-b border-slate-200/80 bg-[radial-gradient(circle_at_top_right,rgba(6,182,212,0.13),transparent_30%),radial-gradient(circle_at_left,rgba(59,130,246,0.12),transparent_34%),linear-gradient(180deg,#ffffff_0%,#f7fbff_100%)] px-4 py-3 sm:px-4 sm:py-3 max-[1440px]:px-3 max-[1440px]:py-2.5 max-[1366px]:px-3 max-[1366px]:py-2 min-[1920px]:px-6 min-[1920px]:py-5">
            <div className="pointer-events-none absolute inset-0">
              <div className="absolute -left-8 top-0 h-36 w-36 rounded-full bg-blue-100/60 blur-3xl" />
              <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-cyan-100/70 blur-3xl" />
            </div>

            <DialogHeader className="relative gap-2 text-left max-[1366px]:gap-1.5 min-[1920px]:gap-4">
              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-black shadow-sm max-[1366px]:gap-1.5 max-[1366px]:px-2 max-[1366px]:py-0.5 max-[1366px]:text-[9px] min-[1920px]:px-3 min-[1920px]:py-1.5 min-[1920px]:text-[11px]">
                <FilePenLine className="h-3.5 w-3.5 text-blue-700 min-[1920px]:h-4 min-[1920px]:w-4" />
                {isCreateMode ? "Новая запись журнала" : "Операция журнала"}
              </div>

              <div className="flex flex-col gap-2.5 min-[1080px]:flex-row min-[1080px]:items-end min-[1080px]:justify-between max-[1366px]:gap-2 min-[1920px]:gap-4">
                <div className="max-w-3xl">
                  <DialogTitle className="text-[1.25rem] font-bold tracking-tight text-black max-[1440px]:text-xl max-[1366px]:text-lg min-[1920px]:text-[clamp(1.4rem,2vw,1.95rem)]">
                    {isCreateMode ? "Новая операция" : "Редактирование операции"}
                  </DialogTitle>
                  <DialogDescription className="mt-1 max-w-2xl text-[11px] leading-4 text-black/65 max-[1366px]:text-[10px] max-[1366px]:leading-4 min-[1920px]:mt-2 min-[1920px]:text-[13px] min-[1920px]:leading-6">
                    {isCreateMode
                      ? "Запись сразу сохранится в журнал после нажатия кнопки."
                      : "Изменения применятся сразу и обновят журнал в один шаг."}
                  </DialogDescription>
                </div>

                <div className="grid gap-2 sm:grid-cols-2 min-[1080px]:min-w-[300px] max-[1366px]:gap-1.5 min-[1920px]:min-w-[420px]">
                  <div className="rounded-[18px] border border-slate-200/90 bg-white px-3 py-2 shadow-[0_18px_40px_-34px_rgba(15,23,42,0.28)] max-[1366px]:rounded-[16px] max-[1366px]:px-2.5 max-[1366px]:py-1.5 min-[1920px]:rounded-[22px] min-[1920px]:px-4 min-[1920px]:py-3">
                    <div className="text-[9px] font-bold uppercase tracking-[0.14em] text-black/45 max-[1366px]:text-[8px] min-[1920px]:text-[10px]">
                      {isCreateMode ? "Статус" : "ID записи"}
                    </div>
                    <div className="mt-1 break-words text-[13px] font-semibold text-black max-[1366px]:text-[12px] min-[1920px]:mt-1.5 min-[1920px]:text-[14px]">
                      {isCreateMode ? "Новая запись" : transaction?.id}
                    </div>
                  </div>

                  <div className="rounded-[18px] border border-slate-200/90 bg-white px-3 py-2 shadow-[0_18px_40px_-34px_rgba(15,23,42,0.28)] max-[1366px]:rounded-[16px] max-[1366px]:px-2.5 max-[1366px]:py-1.5 min-[1920px]:rounded-[22px] min-[1920px]:px-4 min-[1920px]:py-3">
                    <div className="text-[9px] font-bold uppercase tracking-[0.14em] text-black/45 max-[1366px]:text-[8px] min-[1920px]:text-[10px]">
                      Сумма операции
                    </div>
                    <div className="mt-1 text-[15px] font-bold tracking-tight text-black max-[1366px]:text-[14px] min-[1920px]:mt-1.5 min-[1920px]:text-[18px]">
                      {amountPreview}
                    </div>
                  </div>
                </div>
              </div>
            </DialogHeader>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden bg-[linear-gradient(180deg,rgba(248,250,252,0.72),rgba(255,255,255,1))] px-4 py-3 sm:px-4 sm:py-3 max-[1440px]:px-3 max-[1440px]:py-2.5 max-[1366px]:px-2.5 max-[1366px]:py-2 min-[1920px]:px-6 min-[1920px]:py-6">
            <div className="grid gap-2.5 min-[1024px]:grid-cols-[minmax(0,1.55fr)_minmax(250px,0.9fr)] max-[1366px]:gap-2 min-[1920px]:gap-4 min-[1920px]:grid-cols-[minmax(0,1.45fr)_minmax(300px,0.95fr)]">
              <div className="space-y-2.5 max-[1366px]:space-y-2 min-[1920px]:space-y-4">
                <SectionCard
                  icon={<CalendarDays className="h-5 w-5" />}
                  title="Платеж и счет"
                  description="Дата, период ОПиУ и банковский счет."
                  accent="blue"
                >
                  <div className="grid gap-2 sm:grid-cols-2 min-[1180px]:grid-cols-3 max-[1366px]:gap-1.5 min-[1920px]:gap-3">
                    <FieldSurface label="Дата платежа ДДС" error={errors.paymentDate}>
                      <DatePicker
                        field={{
                          value: values.paymentDate,
                          onChange: (date) => handleValueChange("paymentDate", date),
                        }}
                        buttonClassName={cn(SURFACE_INPUT_CLASS, "w-full")}
                      />
                    </FieldSurface>

                    <FieldSurface
                      label="Период ОПиУ"
                      error={errors.periodOpu}
                      hint={
                        <label className="inline-flex items-center gap-1.5 text-[10px] font-medium text-black/65 max-[1366px]:text-[9px] min-[1920px]:gap-2 min-[1920px]:text-[11px]">
                          <Checkbox
                            checked={values.usePeriodOpu}
                            onCheckedChange={(checked) => {
                              const enabled = checked === true;
                              handleValueChange("usePeriodOpu", enabled);
                              handleValueChange(
                                "periodOpu",
                                enabled
                                  ? values.periodOpu ?? values.paymentDate
                                  : null,
                              );
                            }}
                          />
                          Учитывать дату в ОПиУ
                        </label>
                      }
                    >
                      {values.usePeriodOpu ? (
                        <DatePicker
                          field={{
                            value: values.periodOpu,
                            onChange: (date) => handleValueChange("periodOpu", date),
                          }}
                          buttonClassName={cn(SURFACE_INPUT_CLASS, "w-full")}
                        />
                      ) : (
                        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-3 py-2 text-[11px] italic text-black/50 max-[1366px]:rounded-[14px] max-[1366px]:px-2 max-[1366px]:py-1.5 max-[1366px]:text-[10px]">
                          Дата не используется для ОПиУ
                        </div>
                      )}
                    </FieldSurface>

                    <FieldSurface label="Счет" error={errors.accountId}>
                      <SelectSearch
                        options={accountOptions}
                        value={values.accountId}
                        onValueChange={(value) => handleValueChange("accountId", value)}
                        placeholder="Выберите счет"
                        className={SURFACE_INPUT_CLASS}
                        contentClassName="min-w-[16rem] max-w-[calc(100vw-1.5rem)]"
                      />
                    </FieldSurface>
                  </div>
                </SectionCard>

                <SectionCard
                  icon={<FolderTree className="h-5 w-5" />}
                  title="Классификация операции"
                  description="Статья ДДС, направление и сумма."
                  accent="emerald"
                >
                  <div className="grid gap-2 sm:grid-cols-2 min-[1180px]:grid-cols-3 max-[1366px]:gap-1.5 min-[1920px]:gap-3">
                    <FieldSurface label="Статья ДДС" error={errors.ddsDirectoryId}>
                      <SelectSearch
                        options={ddsOptions}
                        value={values.ddsDirectoryId}
                        onValueChange={(value) =>
                          handleValueChange("ddsDirectoryId", value)
                        }
                        placeholder="Выберите статью"
                        className={SURFACE_INPUT_CLASS}
                        contentClassName="min-w-[16rem] max-w-[calc(100vw-1.5rem)]"
                      />
                    </FieldSurface>

                    <FieldSurface
                      label="Направление"
                      hint="Если не выбрано, сохраним как «Без направления»."
                    >
                      <SelectSearch
                        options={directionOptions}
                        value={values.directionsId}
                        onValueChange={(value) =>
                          handleValueChange("directionsId", value)
                        }
                        placeholder="Можно не выбирать"
                        className={SURFACE_INPUT_CLASS}
                        contentClassName="min-w-[16rem] max-w-[calc(100vw-1.5rem)]"
                      />
                    </FieldSurface>

                    <FieldSurface label="Сумма" error={errors.paymentAmount}>
                      <Input
                        type="number"
                        inputMode="decimal"
                        value={values.paymentAmount}
                        onChange={(event) =>
                          handleValueChange("paymentAmount", event.target.value)
                        }
                        className={SURFACE_INPUT_CLASS}
                        placeholder="Введите сумму"
                      />
                    </FieldSurface>
                  </div>
                </SectionCard>

                <SectionCard
                  icon={<Scale className="h-5 w-5" />}
                  title="Налог и контрагент"
                  description="Дополнительные реквизиты учета."
                  accent="amber"
                >
                  <div className="grid gap-2 sm:grid-cols-2 max-[1366px]:gap-1.5 min-[1920px]:gap-3">
                    <FieldSurface label="Налоговая ставка" hint="Поле можно очистить">
                      <SelectSearch
                        options={taxRateOptions}
                        value={values.taxRateId}
                        onValueChange={(value) => handleValueChange("taxRateId", value)}
                        placeholder="Выберите ставку"
                        className={SURFACE_INPUT_CLASS}
                        contentClassName="min-w-[16rem] max-w-[calc(100vw-1.5rem)]"
                      />
                    </FieldSurface>

                    <FieldSurface
                      label="Контрагент"
                      hint="Поле можно оставить пустым"
                    >
                      <SelectSearch
                        options={contractorOptions}
                        value={values.contractorsId}
                        onValueChange={(value) =>
                          handleValueChange("contractorsId", value)
                        }
                        placeholder="Выберите контрагента"
                        className={SURFACE_INPUT_CLASS}
                        contentClassName="min-w-[16rem] max-w-[calc(100vw-1.5rem)]"
                      />
                    </FieldSurface>
                  </div>
                </SectionCard>
              </div>

              <div className="space-y-2.5 max-[1366px]:space-y-2 min-[1920px]:space-y-4">
                <SectionCard
                  icon={<Landmark className="h-5 w-5" />}
                  title="Назначение платежа"
                  description="Краткое описание назначения операции."
                  accent="slate"
                >
                  <div className="rounded-[16px] border border-slate-200/90 bg-white/88 p-2 shadow-[0_12px_28px_-28px_rgba(15,23,42,0.28)] max-[1366px]:rounded-[14px] max-[1366px]:p-1.5 min-[1920px]:rounded-[20px] min-[1920px]:p-3">
                    <textarea
                      value={values.whatPayingFor}
                      onChange={(event) =>
                        handleValueChange("whatPayingFor", event.target.value)
                      }
                      className={TEXTAREA_CLASS}
                      placeholder="Например: аренда, налоги, услуги подрядчика"
                      maxLength={255}
                    />
                    <div className="mt-1.5 flex items-center justify-between gap-3 text-[10px] text-black/45 max-[1366px]:text-[9px] min-[1920px]:mt-2 min-[1920px]:text-[11px]">
                      <span>
                        {errors.whatPayingFor
                          ? errors.whatPayingFor
                          : "До 255 символов"}
                      </span>
                      <span>{values.whatPayingFor.length}/255</span>
                    </div>
                  </div>
                </SectionCard>

                <SectionCard
                  icon={<MessageSquareText className="h-5 w-5" />}
                  title="Комментарий"
                  description="Внутренний комментарий для команды."
                  accent="blue"
                >
                  <div className="rounded-[16px] border border-slate-200/90 bg-white/88 p-2 shadow-[0_12px_28px_-28px_rgba(15,23,42,0.28)] max-[1366px]:rounded-[14px] max-[1366px]:p-1.5 min-[1920px]:rounded-[20px] min-[1920px]:p-3">
                    <textarea
                      value={values.comment}
                      onChange={(event) =>
                        handleValueChange("comment", event.target.value)
                      }
                      className={TEXTAREA_CLASS}
                      placeholder="Например: импорт из выписки или ручная корректировка"
                      maxLength={500}
                    />
                    <div className="mt-1.5 flex items-center justify-between gap-3 text-[10px] text-black/45 max-[1366px]:text-[9px] min-[1920px]:mt-2 min-[1920px]:text-[11px]">
                      <span>
                        {errors.comment ? errors.comment : "До 500 символов"}
                      </span>
                      <span>{values.comment.length}/500</span>
                    </div>
                  </div>
                </SectionCard>
              </div>
            </div>
          </div>

          <DialogFooter className="shrink-0 items-center justify-between border-t border-slate-200/80 bg-white px-4 py-3 sm:px-4 max-[1440px]:px-3 max-[1440px]:py-2.5 max-[1366px]:px-2.5 max-[1366px]:py-2 min-[1920px]:px-6 min-[1920px]:py-4">
            <div className="hidden text-[12px] text-black/50 min-[1920px]:block">
              Сохранение выполняется сразу после нажатия кнопки.
            </div>

            <div className="flex w-full justify-end gap-2 md:w-auto">
              <Button
                variant="outline"
                onClick={onClose}
                disabled={isSaving}
                className="h-9 rounded-lg border-slate-200 px-3 text-[11px] font-semibold text-black max-[1366px]:h-8 max-[1366px]:rounded-[10px] max-[1366px]:px-2.5 max-[1366px]:text-[10px] min-[1920px]:h-11 min-[1920px]:rounded-2xl min-[1920px]:px-5 min-[1920px]:text-[12px]"
              >
                Отмена
              </Button>
              <Button
                onClick={() => void handleSubmit()}
                disabled={!hasChanges || isSaving}
                className="h-9 rounded-lg px-3 text-[11px] font-semibold shadow-[0_16px_34px_-24px_rgba(37,99,235,0.55)] max-[1366px]:h-8 max-[1366px]:rounded-[10px] max-[1366px]:px-2.5 max-[1366px]:text-[10px] min-[1920px]:h-11 min-[1920px]:rounded-2xl min-[1920px]:px-5 min-[1920px]:text-[12px]"
              >
                {isSaving ? "Сохранение..." : "Сохранить"}
              </Button>
            </div>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
