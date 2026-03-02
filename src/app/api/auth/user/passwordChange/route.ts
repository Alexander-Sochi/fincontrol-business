import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAMES } from '@/lib/cookieNames';

export async function PUT(req: NextRequest) {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;
    const body = await req.json();
    const res = await fetch(
      `${process.env.URL_BACK}/auth/CreateAccount/UpdateUserPassword`,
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
      if (res.status === 409) {
        throw new Error("Неверный старый пароль" as string);
      }
      throw new Error(
        "Неизвестная ошибка при обновлении пароля, обратитесь в техподдержку" as string,
      );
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
