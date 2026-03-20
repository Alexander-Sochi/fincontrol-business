import { cookies } from "next/headers";
import { COOKIE_NAMES } from "@/lib/cookieNames";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

  const res = await fetch(
    `${process.env.URL_BACK}/auth/CreateAccount/GetUsers`,
    {
      method: "GET",
      headers: {
        authorization: `Bearer ${token}`,
      },
    },
  );

  if (!res.ok) {
    return NextResponse.json({ success: false });
  }

  const data = await res.json();
  return NextResponse.json({ success: true, data });
}

export async function PUT(req: NextRequest) {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;
    const body = await req.json();
    const res = await fetch(
      `${process.env.URL_BACK}/auth/CreateAccount/UpdateChild`,
      {
        method: "PUT",
        body: JSON.stringify(body),
        headers: {
          "Content-Type": "application/json",
          authorization: `Bearer ${token}`,
        },
      },
    );

    if (!res.ok) {
      if (res.status === 400) {
        throw new Error("Введены некорректные данные" as string);
      }
      throw new Error("Неизвестная ошибка при обновлении данных" as string);
    }

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    return NextResponse.json({
      success: false,
      message: error instanceof Error ? error.message : "",
    });
  }
}
