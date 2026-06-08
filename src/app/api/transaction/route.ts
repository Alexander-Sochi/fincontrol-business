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

    const res = await fetch(`${process.env.URL_BACK}/finapi/TransactionLog/Get`, {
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
    const res = await fetch(`${process.env.URL_BACK}/finapi/TransactionLog/Put`, {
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
            "Не удалось обновить данные журнала операций",
          ),
        },
        { status: getBackendErrorStatus(res) }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("API transaction PUT error:", error);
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
    const res = await fetch(`${process.env.URL_BACK}/finapi/TransactionLog/Post`, {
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
          error: getBackendErrorMessage(data, "Не удалось создать новую операцию"),
        },
        { status: getBackendErrorStatus(res) }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("API transaction POST error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 }
    );
  }
}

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

    const res = await fetch(`${process.env.URL_BACK}/finapi/TransactionLog/Delete`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(ids),
    });

    if (!res.ok) {
      const data = await readBackendPayload(res);

      return NextResponse.json(
        {
          error: getBackendErrorMessage(
            data,
            "Не удалось удалить записи операций",
          ),
        },
        { status: getBackendErrorStatus(res) }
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
