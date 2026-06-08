import { cookies } from "next/headers";
import { COOKIE_NAMES } from '@/lib/cookieNames';
import {
  getBackendErrorMessage,
  getBackendErrorStatus,
  readBackendPayload,
} from "@/lib/apiRouteResponse";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;


    if (!token) {
      return NextResponse.json(
        { error: "Не авторизован" },
        { status: 401 }
      );
    }
    
    const res = await fetch(`${process.env.URL_BACK}/finapi/AuthTokensWB/Get`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });
    if (res.status === 204 || res.status === 404) {
      return new NextResponse(null, { status: 204 });
    }

    const data = await readBackendPayload(res);

    if (!res.ok) {
      return NextResponse.json(
        {
          error: getBackendErrorMessage(data, "Не удалось получить данные."),
        },
        { status: getBackendErrorStatus(res) }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("API directions error:", error);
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
      return NextResponse.json(
        { error: "Не авторизован" },
        { status: 401 }
      );
    }

    const body = await req.json();

    const res = await fetch(`${process.env.URL_BACK}/finapi/AuthTokensWB/Post`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });

    const requestBody = await readBackendPayload(res);

    if (!res.ok) {
      const message =
        requestBody && typeof requestBody === "object" && !Array.isArray(requestBody)
          ? requestBody.message
          : null;

      if (typeof message === "string" && message.startsWith("IDX12709")) {
        return NextResponse.json(
          { error: "Серверу не удалось распознать ключ." },
          { status: getBackendErrorStatus(res) }
        );
      } else if (res.status === 400) {
        return NextResponse.json(
          { error: "Не удалось добавить ключ, возможно он уже существует или он не работает" },
          { status: getBackendErrorStatus(res) }
        );
      }
      return NextResponse.json(
        {
          error: getBackendErrorMessage(
            requestBody,
            "Внутренняя ошибка сервера",
          ),
        },
        { status: getBackendErrorStatus(res) }
      );
    }

    return NextResponse.json(requestBody ?? null);
  } catch (error) {
    console.error("API directions POST error:", error);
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
      return NextResponse.json(
        { error: "Не авторизован" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const res = await fetch(`${process.env.URL_BACK}/finapi/AuthTokensWB/Put`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });

    const requestBody = await readBackendPayload(res);

    if (!res.ok) {
      const message =
        requestBody && typeof requestBody === "object" && !Array.isArray(requestBody)
          ? requestBody.message
          : null;

      if (typeof message === "string" && message.startsWith("IDX12709")) {
        return NextResponse.json(
          { error: "Серверу не удалось распознать ключ." },
          { status: getBackendErrorStatus(res) }
        );
      } else if (res.status === 400) {
        return NextResponse.json(
          { error: "Не удалось обновить ключ, возможно он уже существует или он не работает" },
          { status: getBackendErrorStatus(res) }
        );
      }
      return NextResponse.json(
        {
          error: getBackendErrorMessage(
            requestBody,
            "Внутренняя ошибка сервера",
          ),
        },
        { status: getBackendErrorStatus(res) }
      );
    }

    return NextResponse.json(requestBody ?? null);
  } catch (error) {
    console.error("API directions PUT error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 }
    );
  }
} 
