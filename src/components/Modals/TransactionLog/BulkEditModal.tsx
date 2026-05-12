"use client";

import { type ReactNode, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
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
import { Checkbox } from "@/components/ui/checkbox";
import DatePicker from "@/components/DatePicker/DatePicker";
import { AdditionalDataTransaction } from "@/types/types";
import {
  findNoDirectionId,
  NO_DIRECTION_LABEL,
  NO_DIRECTION_SENTINEL,
} from "@/lib/transaction";
import { getDdsSelectLabel, isSystemDdsItem } from "@/lib/ddsDirectorySystem";

interface BulkEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (
    editedFields: Record<string, string | number | null>,
  ) => Promise<void> | void;
  additionalData: Partial<AdditionalDataTransaction>;
  isSaving?: boolean;
}

type BulkFieldKey =
  | "paymentDate"
  | "accountId"
  | "periodOpu"
  | "ddsDirectoryId"
  | "directionsId"
  | "paymentAmount"
  | "taxRateId"
  | "contractorsId"
  | "whatPayingFor"
  | "comment";

type BulkEditValues = {
  paymentDate: Date | null;
  accountId: string;
  periodOpu: Date | null;
  clearPeriodOpu: boolean;
  ddsDirectoryId: string;
  directionsId: string;
  paymentAmount: string;
  taxRateId: string;
  contractorsId: string;
  whatPayingFor: string;
  comment: string;
};

const INITIAL_SELECTED_FIELDS: Record<BulkFieldKey, boolean> = {
  paymentDate: false,
  accountId: false,
  periodOpu: false,
  ddsDirectoryId: false,
  directionsId: false,
  paymentAmount: false,
  taxRateId: false,
  contractorsId: false,
  whatPayingFor: false,
  comment: false,
};

const INITIAL_VALUES: BulkEditValues = {
  paymentDate: null,
  accountId: "",
  periodOpu: null,
  clearPeriodOpu: false,
  ddsDirectoryId: "",
  directionsId: "",
  paymentAmount: "",
  taxRateId: "NULL",
  contractorsId: "NULL",
  whatPayingFor: "",
  comment: "",
};

function BulkFieldCard({
  checked,
  label,
  onCheckedChange,
  children,
  wide = false,
}: {
  checked: boolean;
  label: string;
  onCheckedChange: (value: boolean) => void;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className={[
        "rounded-2xl border border-slate-200/80 bg-white/90 p-4 shadow-[0_14px_30px_-24px_rgba(15,23,42,0.35)]",
        wide ? "sm:col-span-2" : "",
        checked ? "border-blue-200 bg-blue-50/60" : "",
      ].join(" ")}
    >
      <label className="mb-3 flex items-center gap-2 text-sm font-medium text-slate-900">
        <Checkbox checked={checked} onCheckedChange={onCheckedChange} />
        <span>{label}</span>
      </label>
      <div className={checked ? "opacity-100" : "pointer-events-none opacity-60"}>
        {children}
      </div>
    </div>
  );
}

export default function BulkEditModal({
  isOpen,
  onClose,
  onSave,
  additionalData,
  isSaving = false,
}: BulkEditModalProps) {
  const [selectedFields, setSelectedFields] = useState(INITIAL_SELECTED_FIELDS);
  const [values, setValues] = useState(INITIAL_VALUES);

  const hasChanges = useMemo(
    () => Object.values(selectedFields).some(Boolean),
    [selectedFields],
  );

  const handleSelect = (key: BulkFieldKey, checked: boolean) => {
    setSelectedFields((prev) => ({ ...prev, [key]: checked }));
  };

  const handleValueChange = <K extends keyof BulkEditValues>(
    key: K,
    value: BulkEditValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const accountOptions =
    additionalData.accounts?.map((account) => ({
      value: account.id,
      label: account.name,
    })) || [];

  const ddsOptions =
    additionalData.ddsDirectory?.map((dds) => ({
      value: dds.id,
      label: getDdsSelectLabel(dds),
      disabled: isSystemDdsItem(dds),
    })) || [];

  const directionOptions = findNoDirectionId(additionalData.directions)
    ? additionalData.directions?.map((direction) => ({
        value: direction.id,
        label: direction.name,
      })) || []
    : [
        { value: NO_DIRECTION_SENTINEL, label: NO_DIRECTION_LABEL },
        ...(
          additionalData.directions?.map((direction) => ({
            value: direction.id,
            label: direction.name,
          })) || []
        ),
      ];

  const taxRateOptions = [
    { value: "NULL", label: "Без ставки" },
    ...(additionalData.taxRate?.map((tax) => ({
      value: String(tax.id),
      label: `${tax.value}%`,
    })) || []),
  ];

  const contractorOptions = [
    { value: "NULL", label: "Без контрагента" },
    ...(additionalData.contractors?.map((contractor) => ({
      value: contractor.id,
      label: contractor.name,
    })) || []),
  ];

  const handleSubmit = async () => {
    if (isSaving) {
      return;
    }

    const editedFields: Record<string, string | number | null> = {};

    if (selectedFields.paymentDate && values.paymentDate) {
      editedFields.paymentDate = values.paymentDate.toISOString();
    }

    if (selectedFields.accountId && values.accountId) {
      editedFields.accountId = values.accountId;
    }

    if (selectedFields.periodOpu) {
      if (values.clearPeriodOpu) {
        editedFields.periodOpu = null;
      } else if (values.periodOpu) {
        editedFields.periodOpu = values.periodOpu.toISOString();
      }
    }

    if (selectedFields.ddsDirectoryId && values.ddsDirectoryId) {
      editedFields.ddsDirectoryId = values.ddsDirectoryId;
    }

    if (selectedFields.directionsId) {
      editedFields.directionsId = values.directionsId;
    }

    if (selectedFields.paymentAmount && values.paymentAmount !== "") {
      const parsedAmount = Number(values.paymentAmount);
      if (!Number.isNaN(parsedAmount) && parsedAmount >= 0) {
        editedFields.paymentAmount = parsedAmount;
      }
    }

    if (selectedFields.taxRateId) {
      editedFields.taxRateId =
        values.taxRateId === "NULL" ? null : values.taxRateId;
    }

    if (selectedFields.contractorsId) {
      editedFields.contractorsId =
        values.contractorsId === "NULL" ? null : values.contractorsId;
    }

    if (selectedFields.whatPayingFor) {
      editedFields.whatPayingFor = values.whatPayingFor.trim();
    }

    if (selectedFields.comment) {
      editedFields.comment = values.comment;
    }

    if (Object.keys(editedFields).length === 0) {
      return;
    }

    await onSave(editedFields);
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => !open && !isSaving && onClose()}
    >
      <DialogContent className="w-[min(96vw,860px)] max-h-[calc(100vh-1rem)] max-w-none overflow-y-auto rounded-[28px] p-4 sm:max-h-[calc(100vh-1.5rem)] sm:p-5 min-[1366px]:p-6">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold sm:text-2xl">
            Групповое редактирование
          </DialogTitle>
          <DialogDescription>
            Выберите поля, которые нужно применить ко всем отмеченным
            операциям.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 sm:grid-cols-2">
          <BulkFieldCard
            checked={selectedFields.paymentDate}
            label="Дата платежа ДДС"
            onCheckedChange={(checked) =>
              handleSelect("paymentDate", checked as boolean)
            }
          >
            <DatePicker
              field={{
                value: values.paymentDate,
                onChange: (date) => handleValueChange("paymentDate", date),
              }}
            />
          </BulkFieldCard>

          <BulkFieldCard
            checked={selectedFields.accountId}
            label="Наименование счета"
            onCheckedChange={(checked) =>
              handleSelect("accountId", checked as boolean)
            }
          >
            <SelectSearch
              options={accountOptions}
              value={values.accountId}
              onValueChange={(value) => handleValueChange("accountId", value)}
              placeholder="Выберите счет"
            />
          </BulkFieldCard>

          <BulkFieldCard
            checked={selectedFields.periodOpu}
            label="Период ОПиУ"
            onCheckedChange={(checked) =>
              handleSelect("periodOpu", checked as boolean)
            }
          >
            <div className="space-y-3">
              <label className="flex items-center gap-2 text-sm text-slate-600">
                <Checkbox
                  checked={values.clearPeriodOpu}
                  onCheckedChange={(checked) =>
                    handleValueChange("clearPeriodOpu", checked as boolean)
                  }
                />
                Очистить дату
              </label>

              {!values.clearPeriodOpu ? (
                <DatePicker
                  field={{
                    value: values.periodOpu,
                    onChange: (date) => handleValueChange("periodOpu", date),
                  }}
                />
              ) : null}
            </div>
          </BulkFieldCard>

          <BulkFieldCard
            checked={selectedFields.ddsDirectoryId}
            label="Статья"
            onCheckedChange={(checked) =>
              handleSelect("ddsDirectoryId", checked as boolean)
            }
          >
            <SelectSearch
              options={ddsOptions}
              value={values.ddsDirectoryId}
              onValueChange={(value) =>
                handleValueChange("ddsDirectoryId", value)
              }
              placeholder="Выберите статью"
            />
          </BulkFieldCard>

          <BulkFieldCard
            checked={selectedFields.directionsId}
            label="Направление"
            onCheckedChange={(checked) =>
              handleSelect("directionsId", checked as boolean)
            }
          >
            <SelectSearch
              options={directionOptions}
              value={values.directionsId}
              onValueChange={(value) =>
                handleValueChange("directionsId", value)
              }
              placeholder="Можно не выбирать"
            />
          </BulkFieldCard>

          <BulkFieldCard
            checked={selectedFields.paymentAmount}
            label="Сумма"
            onCheckedChange={(checked) =>
              handleSelect("paymentAmount", checked as boolean)
            }
          >
            <Input
              type="number"
              value={values.paymentAmount}
              onChange={(event) =>
                handleValueChange("paymentAmount", event.target.value)
              }
              className="h-10 rounded-2xl bg-white"
              min={0}
              placeholder="Введите сумму"
            />
          </BulkFieldCard>

          <BulkFieldCard
            checked={selectedFields.taxRateId}
            label="Налоговая ставка"
            onCheckedChange={(checked) =>
              handleSelect("taxRateId", checked as boolean)
            }
          >
            <SelectSearch
              options={taxRateOptions}
              value={values.taxRateId}
              onValueChange={(value) => handleValueChange("taxRateId", value)}
              placeholder="Выберите ставку"
            />
          </BulkFieldCard>

          <BulkFieldCard
            checked={selectedFields.contractorsId}
            label="Кому платим"
            onCheckedChange={(checked) =>
              handleSelect("contractorsId", checked as boolean)
            }
          >
            <SelectSearch
              options={contractorOptions}
              value={values.contractorsId}
              onValueChange={(value) =>
                handleValueChange("contractorsId", value)
              }
              placeholder="Выберите контрагента"
            />
          </BulkFieldCard>

          <BulkFieldCard
            checked={selectedFields.whatPayingFor}
            label="За что платим"
            onCheckedChange={(checked) =>
              handleSelect("whatPayingFor", checked as boolean)
            }
            wide={true}
          >
            <Input
              value={values.whatPayingFor}
              onChange={(event) =>
                handleValueChange("whatPayingFor", event.target.value)
              }
              className="h-10 rounded-2xl bg-white"
              maxLength={255}
              placeholder="Текст назначения платежа"
            />
          </BulkFieldCard>

          <BulkFieldCard
            checked={selectedFields.comment}
            label="Комментарий"
            onCheckedChange={(checked) =>
              handleSelect("comment", checked as boolean)
            }
            wide={true}
          >
            <Input
              value={values.comment}
              onChange={(event) =>
                handleValueChange("comment", event.target.value)
              }
              className="h-10 rounded-2xl bg-white"
              maxLength={500}
              placeholder="Комментарий к операциям"
            />
          </BulkFieldCard>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSaving}
            className="h-10 rounded-2xl px-5"
          >
            Отмена
          </Button>
          <Button
            type="button"
            onClick={() => void handleSubmit()}
            className="h-10 rounded-2xl px-5"
            disabled={!hasChanges || isSaving}
          >
            {isSaving ? "Сохранение..." : "Применить изменения"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
