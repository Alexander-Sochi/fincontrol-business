// src/lib/wb-reports.ts

import { WbBackendWeeklyReport } from "@/types/types";

export async function fetchWbReports(): Promise<WbBackendWeeklyReport[]> {
  const res = await fetch("/api/wbBackendWeeklyReport");
  if (!res.ok) {
    throw new Error("Ошибка при загрузке");
  }
  return res.json();
}

export async function fetchWbReportsByDateRange(from: string, to: string): Promise<WbBackendWeeklyReport[]> {
  const res = await fetch(`/api/wbBackendWeeklyReport/GetDate/${from}/${to}`);
  if (!res.ok) {
    throw new Error("Ошибка при загрузке по дате");
  }
  return res.json();
}
export async function fetchWbCabinetReportsByDateRange(from: string, to: string): Promise<WbBackendWeeklyReport[]> {
  const res = await fetch(`/api/wbCabinetWeeklyReport/GetDate/${from}/${to}`);
  if (!res.ok) {
    throw new Error("Ошибка при загрузке данных из кабинета");
  }
  return res.json();
}
export async function updateWbReports(reports: WbBackendWeeklyReport[]): Promise<WbBackendWeeklyReport[] | null> {
  const res = await fetch(`/api/wbBackendWeeklyReport/Put`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(reports),
  });

  if (!res.ok) {
    let errorText = "Ошибка обновления";
    try {
      const errorData = await res.json();
      errorText = errorData?.error || errorText;
    } catch  {}
    throw new Error(errorText);
  }

  const contentLength = res.headers.get("content-length");
  if (contentLength === "0") {
    return null;
  }

  try {
    return await res.json();
  } catch (e) {
    console.warn("Успешный ответ, но не удалось распарсить JSON", e);
    return null;
  }
}

export async function deleteWbReports(ids: string[]): Promise<void> {
  if (!Array.isArray(ids) || ids.length === 0) {
    throw new Error("Массив ID не указан или пуст");
  }

  const res = await fetch(`/api/wbBackendWeeklyReport/Delete`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(ids),
  });

  if (!res.ok) {
    let errorText = "Ошибка удаления";
    try {
      const errorData = await res.json();
      errorText = errorData?.error || errorText;
    } catch  {}
    throw new Error(errorText);
  }
}
export async function postWbReport(
  report: Omit<WbBackendWeeklyReport, "guid">
): Promise<void> {
  const res = await fetch("/api/wbBackendWeeklyReport/Post", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify([report]),
  });

  if (!res.ok) {
    const data = await res.json();
    throw new Error(data?.error || "Ошибка при добавлении");
  }
}

export async function importWbExcel(file: File): Promise<void> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch("/api/wbBackendWeeklyReport/ImportExcel", {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data?.error || "Ошибка импорта Excel");
  }
}
