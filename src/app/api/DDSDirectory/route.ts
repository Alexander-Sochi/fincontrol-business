import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import {
  getBackendErrorMessage,
  getBackendErrorStatus,
  readBackendPayload,
} from "@/lib/apiRouteResponse";
import { COOKIE_NAMES } from "@/lib/cookieNames";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
    }

    const res = await fetch(`${process.env.URL_BACK}/finapi/DDSDirectory/Get`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    if (!res.ok) {
      const data = await readBackendPayload(res);
      const error = getBackendErrorMessage(
        data,
        "Не удалось получить данные ДДС",
      );
      console.error("API DDSDirectory GET backend error:", res.status, error);

      return NextResponse.json(
        { error },
        { status: getBackendErrorStatus(res) },
      );
    }

    const data = await readBackendPayload(res);
    return NextResponse.json(data);
  } catch (error) {
    console.error("API DDSDirectory GET error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 },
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
    const res = await fetch(
      `${process.env.URL_BACK}/finapi/DDSDirectory/Post`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      },
    );

    if (!res.ok) {
      const data = await readBackendPayload(res);
      const error = getBackendErrorMessage(
        data,
        "Не удалось создать новую запись ДДС",
      );
      console.error("API DDSDirectory POST backend error:", res.status, error);

      return NextResponse.json(
        { error },
        { status: getBackendErrorStatus(res) },
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("API DDSDirectory POST error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 },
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
    const res = await fetch(`${process.env.URL_BACK}/finapi/DDSDirectory/Put`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const data = await readBackendPayload(res);
      const error = getBackendErrorMessage(
        data,
        "Не удалось обновить данные ДДС",
      );
      console.error("API DDSDirectory PUT backend error:", res.status, error);

      return NextResponse.json(
        { error },
        { status: getBackendErrorStatus(res) },
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("API DDSDirectory PUT error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 },
    );
  }
}
