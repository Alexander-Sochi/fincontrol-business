import { cookies } from "next/headers";
import { COOKIE_NAMES } from '@/lib/cookieNames';
import { getReportBackendBaseUrl } from "@/lib/reportBackend";
import { NextRequest, NextResponse } from "next/server";

export async function DELETE(req: NextRequest) {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json(
        { error: "Не авторизован" },
        { status: 401 }
      );
    }

    const ids = await req.json();
    
    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json(
        { error: "Массив ID не указан или пуст" },
        { status: 400 }
      );
    }

    const res = await fetch(`${getReportBackendBaseUrl()}/finapi/MountFinancialReportWB/Delete`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(ids),
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: "Не удалось удалить записи операций" },
        { status: res.status }
      );
    }

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("API Transaction DELETE error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 }
    );
  }
} 
