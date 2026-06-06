export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { cookies } from "next/headers";
import { COOKIE_NAMES } from "@/lib/cookieNames";
import { NextRequest, NextResponse } from "next/server";

function getFinapiBaseUrl() {
  const backendUrl = (process.env.URL_BACK ?? "https://core.fintandem.ru")
    .trim()
    .replace(/\/+$/, "");

  // URL_BACK is configured differently across environments; keep /finapi once.
  return backendUrl.endsWith("/finapi") ? backendUrl : `${backendUrl}/finapi`;
}

async function readBackendPayload(response: Response) {
  if (response.status === 204) {
    return { payload: null, text: "" };
  }

  const contentType = response.headers.get("content-type") ?? "";

  // Bank import can return either JSON or a raw gateway/error page.
  if (contentType.includes("application/json")) {
    return {
      payload: await response.json().catch(() => null),
      text: "",
    };
  }

  const text = await response.text().catch(() => "");
  return { payload: null, text };
}

function getBackendMessage(payload: unknown, text: string, fallback: string) {
  if (payload && typeof payload === "object") {
    const data = payload as {
      error?: unknown;
      message?: unknown;
      title?: unknown;
      detail?: unknown;
    };

    for (const value of [data.error, data.message, data.title, data.detail]) {
      if (typeof value === "string" && value.trim()) {
        return value;
      }
    }
  }

  const trimmedText = text.trim();

  if (trimmedText) {
    if (trimmedText.startsWith("<")) {
      // Hide HTML error pages from the UI; users only need the import status.
      return `${fallback}. Сервис временно недоступен.`;
    }

    return trimmedText;
  }

  return fallback;
}

function isBackendError(payload: unknown) {
  if (!payload || typeof payload !== "object") {
    return false;
  }

  const data = payload as { success?: unknown; error?: unknown };
  return data.success === false || Boolean(data.error);
}

export async function POST(req: NextRequest) {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Файл не передан" }, { status: 400 });
    }

    const backendFormData = new FormData();
    // Preserve the uploaded filename so the backend can keep extension-based checks.
    backendFormData.append("file", file, file.name || "bank-statement.txt");

    const response = await fetch(`${getFinapiBaseUrl()}/BankStatement/upload`, {
      method: "POST",
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: backendFormData,
    });

    const { payload, text } = await readBackendPayload(response);

    if (!response.ok || isBackendError(payload)) {
      return NextResponse.json(
        {
          error: getBackendMessage(payload, text, "Ошибка импорта TXT"),
        },
        { status: response.ok ? 400 : response.status },
      );
    }

    const message = getBackendMessage(
      payload,
      text,
      "TXT файл успешно импортирован",
    );

    return NextResponse.json(
      payload && typeof payload === "object" && !Array.isArray(payload)
        ? { ...payload, success: true, message }
        : { success: true, message },
    );
  } catch (error) {
    console.error("ImportTxt error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 },
    );
  }
}
