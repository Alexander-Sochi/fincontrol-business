import { cookies } from "next/headers";
import { COOKIE_NAMES } from "@/lib/cookieNames";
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
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
    }

    const res = await fetch(`${process.env.URL_BACK}/finapi/Account/Get`, {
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
            "Не удалось получить данные счетов",
          ),
        },
        { status: getBackendErrorStatus(res) },
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("API balances error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 },
    );
  }
}
export async function GetCurrent() {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
    }

    const res = await fetch(
      `${process.env.URL_BACK}/finapi/Account/GetCurrent`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      },
    );

    const data = await readBackendPayload(res);

    if (!res.ok) {
      return NextResponse.json(
        {
          error: getBackendErrorMessage(
            data,
            "Не удалось получить данные счетов",
          ),
        },
        { status: getBackendErrorStatus(res) },
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("API balances error:", error);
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
    const res = await fetch(`${process.env.URL_BACK}/finapi/Account/Put`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const data = await readBackendPayload(res);

      return NextResponse.json(
        {
          error: getBackendErrorMessage(
            data,
            "Не удалось обновить данные счета",
          ),
        },
        { status: getBackendErrorStatus(res) },
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("API balances PUT error:", error);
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
    const res = await fetch(`${process.env.URL_BACK}/finapi/Account/Post`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const data = await readBackendPayload(res);

      return NextResponse.json(
        {
          error: getBackendErrorMessage(data, "Не удалось создать новый счет"),
        },
        { status: getBackendErrorStatus(res) },
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("API balances POST error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 },
    );
  }
}
