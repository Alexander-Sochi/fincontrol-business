import { cookies } from "next/headers";
import { COOKIE_NAMES } from '@/lib/cookieNames';
import {
  getBackendErrorMessage,
  getBackendErrorStatus,
  readBackendPayload,
} from "@/lib/apiRouteResponse";
import { NextRequest, NextResponse } from "next/server";

const OZON_URL = `${process.env.URL_BACK}/finapi/AuthTokensOzon`;

export async function GET() {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
    }

    const res = await fetch(OZON_URL, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });
    if (res.status === 204) {
      return new NextResponse(null, { status: 204 });
    }
    const data = await readBackendPayload(res);

    if (!res.ok) {
      return NextResponse.json(
        {
          error: getBackendErrorMessage(
            data,
            "Не удалось получить данные: Видимо ключи Ozon не заполнены",
          ),
        },
        { status: getBackendErrorStatus(res) }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("GET Ozon error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;
    if (!token) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
    }

    const body = await req.json();

    const res = await fetch(OZON_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await readBackendPayload(res);
      return NextResponse.json(
        {
          error: getBackendErrorMessage(err, "Ошибка добавления ключа"),
        },
        { status: getBackendErrorStatus(res) }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("POST Ozon error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;
    if (!token) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
    }

    const body = await req.json();

    const res = await fetch(OZON_URL, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await readBackendPayload(res);
      return NextResponse.json(
        {
          error: getBackendErrorMessage(err, "Ошибка обновления ключа"),
        },
        { status: getBackendErrorStatus(res) }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("PUT Ozon error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 }
    );
  }
}
