export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { cookies } from "next/headers";
import { COOKIE_NAMES } from "@/lib/cookieNames";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json(
        { error: "Не авторизован" },
        { status: 401 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Файл не передан" },
        { status: 400 }
      );
    }

    const backendFormData = new FormData();
    backendFormData.append("file", file);

    const backendBase = process.env.URL_BACK ?? "http://185.239.50.78";

    const res = await fetch(`${backendBase}/finapi/BankStatement/upload`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: backendFormData,
    });

    if (!res.ok) {
      let errorMessage = "Ошибка импорта TXT";

      const contentType = res.headers.get("content-type") ?? "";

      if (contentType.includes("application/json")) {
        const data = await res.json().catch(() => null);
        errorMessage = data?.message || data?.error || errorMessage;
      } else {
        const text = await res.text().catch(() => "");
        errorMessage = text || errorMessage;
      }

      return NextResponse.json(
        { error: errorMessage },
        { status: res.status }
      );
    }

   const data = await res.json().catch(() => null);

    if (!res.ok || data?.success === false || data?.error) {
      return NextResponse.json(
        {
          error: data?.error ?? data?.message ?? "Ошибка импорта TXT",
        },
        { status: res.ok ? 400 : res.status }
      );
    }

    return NextResponse.json({
      success: true,
      message: data?.message ?? "TXT файл успешно импортирован",
    });
  } catch (error) {
    console.error("ImportTxt error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 }
    );
  }
}