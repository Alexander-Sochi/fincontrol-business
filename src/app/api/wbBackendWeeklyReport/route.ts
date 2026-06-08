import { cookies } from "next/headers";
import { COOKIE_NAMES } from '@/lib/cookieNames';
import {
  getBackendErrorMessage,
  getBackendErrorStatus,
  readBackendPayload,
} from "@/lib/apiRouteResponse";
import { getReportBackendBaseUrl } from "@/lib/reportBackend";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json(
        { error: "Не авторизован" },
        { status: 401 }
      );
    }

    const res = await fetch(`${getReportBackendBaseUrl()}/finapi/MountFinancialReportWB/Get`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    const data = await readBackendPayload(res);

    if (!res.ok) {
      return NextResponse.json(
        {
          error: getBackendErrorMessage(
            data,
            "Не удалось получить данные журнала операций",
          ),
        },
        { status: getBackendErrorStatus(res) }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("API transaction error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 }
    );
  }
}
