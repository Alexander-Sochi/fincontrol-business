"use client";

import type { ReactNode } from "react";
import type { Row } from "@tanstack/react-table";
import { Check, CircleAlert, X } from "lucide-react";
import Loader from "@/components/LoaderForTables/Loader";
import {
  TransactionLogFormDate,
  TransactionLogFormField,
  TransactionLogFormSelect,
  type FieldNames,
} from "@/components/Forms/TransactionLog/TransactionLogForms";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import {
  getDdsDirectoryDisplayName,
  isUnallocatedDdsItem,
} from "@/lib/ddsDirectorySystem";
import type {
  AdditionalDataTransaction,
  TransactionLogDataModifyState,
} from "@/types/types";

interface TransactionLogMobileCardsProps {
  rows: Row<TransactionLogDataModifyState>[];
  isLoading: boolean;
  isAddingNew: boolean;
  addedData: Partial<TransactionLogDataModifyState>;
  formErrors: Record<string, boolean>;
  hasUnsavedChanges: boolean;
  ignorePeriodOpu: boolean;
  additionalData: Partial<AdditionalDataTransaction>;
  activeRecordId: string | null;
  fieldLabels: Record<FieldNames, string>;
  findAccountInfo: (accountId: string) => string;
  findDDSDirectoryInfo: (ddsDirectoryId: string) => string;
  findDirectionInfo: (directionsId: string | null | undefined) => string;
  findTaxRateInfo: (taxRateId: string | null) => string | number;
  findContractorInfo: (contractorId: string) => string;
  renderEditableCell: (
    row: Row<TransactionLogDataModifyState>,
    field: FieldNames,
    content: ReactNode,
  ) => ReactNode;
  renderPaymentAmountValue: (
    paymentAmount: number,
    ddsDirectoryId: string,
  ) => ReactNode;
  onOpenRecord: (id: string) => void;
  handleAddNewField: (field: string, value: string | number | null) => void;
  handleIgnorePeriodOpuChange: (checked: boolean) => void;
  handleAddSubmit: () => void;
  handleAddCancel: () => void;
  onSelectionChange: (id: string, selected: boolean) => void;
}

function MobileField({
  label,
  children,
  wide = false,
}: {
  label: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className={[
        "min-w-0 rounded-[20px] border border-slate-200/80 bg-white/85 p-2.5 shadow-[0_12px_30px_-24px_rgba(15,23,42,0.35)] xl:rounded-2xl xl:p-3",
        wide ? "md:col-span-2" : "",
      ].join(" ")}
    >
      <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500 xl:text-[11px]">
        {label}
      </div>
      <div className="min-h-[32px] min-w-0 text-sm font-medium text-slate-800 [overflow-wrap:anywhere]">
        {children}
      </div>
    </div>
  );
}

const shouldIgnoreRecordOpen = (target: EventTarget | null) => {
  if (!(target instanceof Element)) {
    return false;
  }

  return Boolean(
    target.closest(
      'button, input, textarea, label, a, [role="checkbox"], [role="combobox"], [role="listbox"], [role="option"]',
    ),
  );
};

export default function TransactionLogMobileCards({
  rows,
  isLoading,
  isAddingNew,
  addedData,
  formErrors,
  hasUnsavedChanges,
  ignorePeriodOpu,
  additionalData,
  activeRecordId,
  fieldLabels,
  findAccountInfo,
  findDDSDirectoryInfo,
  findDirectionInfo,
  findTaxRateInfo,
  findContractorInfo,
  renderEditableCell,
  renderPaymentAmountValue,
  onOpenRecord,
  handleAddNewField,
  handleIgnorePeriodOpuChange,
  handleAddSubmit,
  handleAddCancel,
  onSelectionChange,
}: TransactionLogMobileCardsProps) {
  const findDDSDirectoryItem = (ddsDirectoryId: string) =>
    additionalData.ddsDirectory?.find((item) => item.id === ddsDirectoryId);

  const renderDDSDirectoryValue = (ddsDirectoryId: string) => {
    const item = findDDSDirectoryItem(ddsDirectoryId);
    const label = item
      ? getDdsDirectoryDisplayName(item)
      : findDDSDirectoryInfo(ddsDirectoryId) || "—";

    if (!isUnallocatedDdsItem(item)) {
      return label;
    }

    return (
      <div className="flex min-w-0 flex-col gap-1">
        <span className="break-words font-semibold text-amber-900">
          {label}
        </span>
        <span className="inline-flex w-fit items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
          <CircleAlert className="h-3 w-3" />
          Требует разнесения
        </span>
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="rounded-[24px] border border-slate-200/80 bg-white/90 p-6 shadow-[0_24px_60px_-36px_rgba(15,23,42,0.35)]">
        <Loader />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {isAddingNew && (
        <section className="rounded-[22px] border border-amber-200/80 bg-amber-50/80 p-3.5 shadow-[0_24px_60px_-36px_rgba(245,158,11,0.45)] xl:rounded-[24px] xl:p-4">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-amber-200/80 pb-3">
            <div>
              <div className="text-sm font-semibold text-slate-900">
                Новая запись
              </div>
              <div className="text-xs text-slate-500">
                Все поля показаны сразу без горизонтального скролла
              </div>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <MobileField label={fieldLabels.paymentDate}>
              <div className="relative min-h-[56px] w-full">
                <TransactionLogFormDate
                  key={`mobile-paymentDate-${addedData.paymentDate}`}
                  id="new"
                  field="paymentDate"
                  initialValue={addedData.paymentDate}
                  onSubmit={(_, __, value) =>
                    handleAddNewField("paymentDate", value)
                  }
                  onCancel={() => {}}
                  fixMode={true}
                  noAbsolute={true}
                />
              </div>
            </MobileField>

            <MobileField label={fieldLabels.accountId}>
              <div className="relative min-h-[56px] w-full">
                <TransactionLogFormSelect
                  id="new"
                  field="accountId"
                  initialValue={addedData.accountId ?? ""}
                  onSubmit={(_, __, value) =>
                    handleAddNewField("accountId", value)
                  }
                  onCancel={() => {}}
                  placeholder={fieldLabels.accountId}
                  additionalData={additionalData}
                  hasError={formErrors.accountId}
                />
              </div>
            </MobileField>

            <MobileField label={fieldLabels.ddsDirectoryId}>
              <div className="relative min-h-[56px] w-full">
                <TransactionLogFormSelect
                  id="new"
                  field="ddsDirectoryId"
                  initialValue={addedData.ddsDirectoryId ?? ""}
                  onSubmit={(_, __, value) =>
                    handleAddNewField("ddsDirectoryId", value)
                  }
                  onCancel={() => {}}
                  placeholder={fieldLabels.ddsDirectoryId}
                  additionalData={additionalData}
                  hasError={formErrors.ddsDirectoryId}
                />
              </div>
            </MobileField>

            <MobileField label={fieldLabels.directionsId}>
              <div className="relative min-h-[56px] w-full">
                <TransactionLogFormSelect
                  id="new"
                  field="directionsId"
                  initialValue={addedData.directionsId ?? ""}
                  onSubmit={(_, __, value) =>
                    handleAddNewField("directionsId", value)
                  }
                  onCancel={() => {}}
                  placeholder={fieldLabels.directionsId}
                  additionalData={additionalData}
                  hasError={formErrors.directionsId}
                />
              </div>
            </MobileField>

            <MobileField label={fieldLabels.periodOpu}>
              <div className="space-y-3">
                <label
                  htmlFor="ignore-period-opu-mobile"
                  className="flex items-center gap-2 text-sm text-slate-600"
                >
                  <Checkbox
                    id="ignore-period-opu-mobile"
                    checked={ignorePeriodOpu}
                    onCheckedChange={handleIgnorePeriodOpuChange}
                    className="size-4 rounded border border-gray-200"
                  />
                  Учитывать дату ОПиУ
                </label>

                {ignorePeriodOpu ? (
                  <div className="relative min-h-[56px] w-full">
                    <TransactionLogFormDate
                      key={`mobile-periodOpu-${addedData.periodOpu}`}
                      id="new"
                      field="periodOpu"
                      initialValue={addedData.periodOpu}
                      onSubmit={(_, __, value) =>
                        handleAddNewField("periodOpu", value)
                      }
                      onCancel={() => {}}
                      fixMode={true}
                      noAbsolute={true}
                    />
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-3 py-2 text-sm italic text-slate-500">
                    Дата не учитывается
                  </div>
                )}
              </div>
            </MobileField>

            <MobileField label={fieldLabels.paymentAmount}>
              <div className="relative min-h-[56px] w-full">
                <TransactionLogFormField
                  id="new"
                  field="paymentAmount"
                  initialValue={addedData.paymentAmount}
                  onSubmit={(_, __, value) =>
                    handleAddNewField("paymentAmount", value)
                  }
                  onCancel={() => {}}
                  placeholder={fieldLabels.paymentAmount}
                  hasError={formErrors.paymentAmount}
                />
              </div>
            </MobileField>

            <MobileField label={fieldLabels.taxRateId}>
              <div className="relative min-h-[56px] w-full">
                <TransactionLogFormSelect
                  id="new"
                  field="taxRateId"
                  initialValue={addedData.taxRateId ?? ""}
                  onSubmit={(_, __, value) =>
                    handleAddNewField("taxRateId", value)
                  }
                  onCancel={() => {}}
                  placeholder={fieldLabels.taxRateId}
                  additionalData={additionalData}
                  hasError={formErrors.taxRateId}
                />
              </div>
            </MobileField>

            <MobileField label={fieldLabels.contractorsId}>
              <div className="relative min-h-[56px] w-full">
                <TransactionLogFormSelect
                  id="new"
                  field="contractorsId"
                  initialValue={addedData.contractorsId ?? ""}
                  onSubmit={(_, __, value) =>
                    handleAddNewField(
                      "contractorsId",
                      value === "NULL" ? null : value,
                    )
                  }
                  onCancel={() => {}}
                  placeholder={fieldLabels.contractorsId}
                  additionalData={additionalData}
                  hasError={formErrors.contractorsId}
                />
              </div>
            </MobileField>

            <MobileField label={fieldLabels.whatPayingFor} wide={true}>
              <div className="relative min-h-[56px] w-full">
                <TransactionLogFormField
                  id="new"
                  field="whatPayingFor"
                  initialValue={addedData.whatPayingFor ?? ""}
                  onSubmit={(_, __, value) =>
                    handleAddNewField("whatPayingFor", value)
                  }
                  onCancel={() => {}}
                  placeholder={fieldLabels.whatPayingFor}
                  hasError={formErrors.whatPayingFor}
                />
              </div>
            </MobileField>

            <MobileField label={fieldLabels.comment} wide={true}>
              <div className="relative min-h-[56px] w-full">
                <TransactionLogFormField
                  id="new"
                  field="comment"
                  initialValue={addedData.comment ?? ""}
                  onSubmit={(_, __, value) =>
                    handleAddNewField("comment", value)
                  }
                  onCancel={() => {}}
                  placeholder={fieldLabels.comment}
                />
              </div>
            </MobileField>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <Button
              onClick={handleAddSubmit}
              disabled={!hasUnsavedChanges}
              className="rounded-2xl"
            >
              <Check className="mr-2 h-4 w-4" />
              Сохранить
            </Button>
            <Button
              variant="outline"
              onClick={handleAddCancel}
              className="rounded-2xl"
            >
              <X className="mr-2 h-4 w-4" />
              Отмена
            </Button>
          </div>
        </section>
      )}

      {rows.map((row) => {
        const isSelectedRow = row.original.isSelected;
        const isEditingRow = activeRecordId === row.original.id;
        const paymentDate = new Date(
          row.original.paymentDate,
        ).toLocaleDateString("ru-RU");
        const periodOpu = row.original.periodOpu
          ? new Date(row.original.periodOpu).toLocaleDateString("ru-RU")
          : "—";
        const taxRate = findTaxRateInfo(row.original.taxRateId ?? null);
        const taxRateLabel =
          typeof taxRate === "number" ? `${taxRate}%` : taxRate;
        const isUnallocatedRow = isUnallocatedDdsItem(
          findDDSDirectoryItem(row.original.ddsDirectoryId),
        );

        return (
          <section
            key={row.id}
            className={[
              "rounded-[22px] border p-3.5 shadow-[0_24px_60px_-36px_rgba(15,23,42,0.35)] transition-all duration-200 xl:rounded-[24px] xl:p-4",
              isSelectedRow
                ? "border-blue-200 bg-blue-50/85"
                : isEditingRow
                  ? "border-amber-200 bg-amber-50/80"
                  : isUnallocatedRow
                    ? "border-amber-200 bg-amber-50/85"
                    : "border-slate-200/80 bg-white/90",
              "cursor-pointer",
            ].join(" ")}
            onClick={(event) => {
              if (shouldIgnoreRecordOpen(event.target)) {
                return;
              }

              onOpenRecord(row.original.id);
            }}
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-3">
              <label className="flex items-center gap-3">
                <Checkbox
                  checked={row.original.isSelected}
                  onCheckedChange={(checked) =>
                    onSelectionChange(row.original.id, checked as boolean)
                  }
                />
                <span className="text-sm font-semibold text-slate-800">
                  Запись
                </span>
              </label>

              <div className="flex flex-wrap items-center gap-2">
                {isSelectedRow ? (
                  <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                    Выбрано
                  </span>
                ) : null}
                {isEditingRow ? (
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                    Редактирование
                  </span>
                ) : null}
                {isUnallocatedRow ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                    <CircleAlert className="h-3.5 w-3.5" />
                    Требует разнесения
                  </span>
                ) : null}
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <MobileField label={fieldLabels.paymentDate}>
                {renderEditableCell(row, "paymentDate", paymentDate)}
              </MobileField>

              <MobileField label={fieldLabels.accountId}>
                {renderEditableCell(
                  row,
                  "accountId",
                  findAccountInfo(row.original.accountId) || "—",
                )}
              </MobileField>

              <MobileField label={fieldLabels.ddsDirectoryId}>
                {renderEditableCell(
                  row,
                  "ddsDirectoryId",
                  renderDDSDirectoryValue(row.original.ddsDirectoryId),
                )}
              </MobileField>

              <MobileField label={fieldLabels.directionsId}>
                {renderEditableCell(
                  row,
                  "directionsId",
                  findDirectionInfo(row.original.directionsId) || "—",
                )}
              </MobileField>

              <MobileField label={fieldLabels.periodOpu}>
                {renderEditableCell(row, "periodOpu", periodOpu)}
              </MobileField>

              <MobileField label={fieldLabels.paymentAmount}>
                {renderEditableCell(
                  row,
                  "paymentAmount",
                  renderPaymentAmountValue(
                    row.original.paymentAmount,
                    row.original.ddsDirectoryId,
                  ),
                )}
              </MobileField>

              <MobileField label={fieldLabels.taxRateId}>
                {renderEditableCell(row, "taxRateId", taxRateLabel)}
              </MobileField>

              <MobileField label={fieldLabels.contractorsId}>
                {renderEditableCell(
                  row,
                  "contractorsId",
                  findContractorInfo(String(row.original.contractorsId)) || "—",
                )}
              </MobileField>

              <MobileField label={fieldLabels.whatPayingFor} wide={true}>
                {renderEditableCell(
                  row,
                  "whatPayingFor",
                  row.original.whatPayingFor || "—",
                )}
              </MobileField>

              <MobileField label={fieldLabels.comment} wide={true}>
                {renderEditableCell(
                  row,
                  "comment",
                  row.original.comment || "—",
                )}
              </MobileField>
            </div>
          </section>
        );
      })}
    </div>
  );
}
