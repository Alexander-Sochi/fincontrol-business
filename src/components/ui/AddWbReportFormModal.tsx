"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { WbBackendWeeklyReport } from "@/types/types";
import { postWbReport } from "@/lib/accountDataWb";
import DatePicker from "@/components/DatePicker/DatePicker";
import { formatApiDate, parseApiDate } from "@/lib/date";

type Props = {
  onSuccess?: () => void;
  onClose: () => void;
};

export default function AddWbReportFormModal({ onSuccess, onClose }: Props) {
  const [formData, setFormData] = useState<Omit<WbBackendWeeklyReport, "guid">>({
    weekStartDate: "",
    weekEndDate: "",
    retailPrice: null,
    retailAmount: null,
    toTransfer: null,
    logisticWb: null,
    penalties: null,
    correctionOfWbRemuneration: null,
    retention: null,
    paidStorage: null,
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "number" ? (value === "" ? null : Number(value)) : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.weekStartDate || !formData.weekEndDate) {
      toast.error("Укажите даты начала и конца недели");
      return;
    }

    try {
      setIsSubmitting(true);
      await postWbReport(formData);
      toast.success("Отчёт успешно создан");

      onSuccess?.();
      onClose();
    } catch (error: unknown) {
  if (error instanceof Error) {
    toast.error(error.message);
  } else {
    toast.error("Ошибка при создании");
  }
}finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center p-4"
      aria-modal="true"
      role="dialog"
      aria-labelledby="modal-title"
    >
   <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto scrollbar-hidden p-8 relative font-sans">

        <h2
          id="modal-title"
          className="text-2xl font-semibold text-gray-900 mb-6 select-none"
        >
          Добавить новый  недельный отчёт
        </h2>

        <form onSubmit={handleSubmit} className="space-y-5">
          <label className="block">
            <span className="text-gray-700 font-medium mb-1 block">Дата начала недели</span>
            <DatePicker
              aria-label="Дата начала недели"
              field={{
                value: parseApiDate(formData.weekStartDate),
                onChange: (date) =>
                  setFormData((current) => ({
                    ...current,
                    weekStartDate: date ? formatApiDate(date) : "",
                  })),
              }}
              buttonClassName="h-11 w-full rounded-xl sm:w-full"
            />
          </label>

          <label className="block">
            <span className="text-gray-700 font-medium mb-1 block">Дата конца недели</span>
            <DatePicker
              aria-label="Дата конца недели"
              field={{
                value: parseApiDate(formData.weekEndDate),
                onChange: (date) =>
                  setFormData((current) => ({
                    ...current,
                    weekEndDate: date ? formatApiDate(date) : "",
                  })),
              }}
              buttonClassName="h-11 w-full rounded-xl sm:w-full"
            />
          </label>

          {[
            { name: "retailAmount", label: "Продажи" },
            { name: "retailPrice", label: "Доход" },
            { name: "toTransfer", label: "К перечислению" },
            { name: "logisticWb", label: "Логистика" },
            { name: "penalties", label: "Штрафы" },
            { name: "correctionOfWbRemuneration", label: "Коррекция вознаграждения ВБ" },
            { name: "retention", label: "Удержания" },
            { name: "paidStorage", label: "Хранение" },
          ].map(({ name, label }) => (
            <label className="block" key={name}>
              <span className="text-gray-700 font-medium mb-1 block">{label}</span>
              <input
                type="number"
                name={name}
                value={formData[name as keyof typeof formData] ?? ""}
                onChange={handleChange}
                min={0}
                step={0.01}
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              />
            </label>
          ))}

          <div className="flex justify-end space-x-3 pt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100 transition"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`px-6 py-2 rounded-lg text-white transition 
                ${
                  isSubmitting
                    ? "bg-blue-300 cursor-not-allowed"
                    : "bg-blue-600 hover:bg-blue-700"
                }`}
            >
              {isSubmitting ? "Сохранение..." : "Добавить отчёт"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
