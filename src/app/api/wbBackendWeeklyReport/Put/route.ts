import { cookies } from "next/headers";
import { COOKIE_NAMES } from '@/lib/cookieNames';
import { getReportBackendBaseUrl } from "@/lib/reportBackend";
import { NextRequest, NextResponse } from "next/server";

export async function PUT(req: NextRequest) {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
    }

    const body = await req.json();

    if (!Array.isArray(body) || !body[0]?.guid) {
      return NextResponse.json({ error: "guid обязателен" }, { status: 400 });
    }

    const res = await fetch(`${getReportBackendBaseUrl()}/finapi/MountFinancialReportWB/Put`, {
      method: "PUT",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });

    const text = await res.text(); // <-- вместо res.json()

    if (!res.ok) {
      return NextResponse.json(text ? JSON.parse(text) : { error: "Ошибка при обновлении" }, { status: res.status });
    }

    // Если пустой ответ, вернём просто успех
    if (!text) {
      return NextResponse.json({ success: true });
    }

    return NextResponse.json(JSON.parse(text));
  } catch (error) {
    console.error("Ошибка обновления:", error);
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 });
  }
}
