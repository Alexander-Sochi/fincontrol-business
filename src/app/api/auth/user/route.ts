import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAMES } from '@/lib/cookieNames';

import {
  fetchCurrentUserInfo,
  syncCurrentUserLicenseCookies,
} from "@/lib/currentUserInfo";

export async function GET() {
  const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

  if (!token) {
    await syncCurrentUserLicenseCookies(null);
    return NextResponse.json({ success: false });
  }

  const data = await fetchCurrentUserInfo(token);

  if (!data) {
    await syncCurrentUserLicenseCookies(null);
    return NextResponse.json({ success: false });
  }

  await syncCurrentUserLicenseCookies(data);

  return NextResponse.json({ success: true, data });
}

export async function PUT(req: NextRequest) {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;
    const body = await req.json();
    const res = await fetch(
      `${process.env.URL_BACK}/auth/CreateAccount/UpdateUserInfo`,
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
