import { cookies } from "next/headers";
import { COOKIE_NAMES } from '@/lib/cookieNames';
import { NextResponse } from "next/server";

import { fetchAndSyncCurrentUserInfo } from "@/lib/currentUserInfo";

type LoginRequestBody = {
  email: string;
  password: string;
};

type OpenIdTokenResponse = {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  token_type?: string;
  error?: string;
  error_description?: string;
};

export async function POST(req: Request) {
  let body: LoginRequestBody;

  try {
    body = (await req.json()) as LoginRequestBody;
  } catch {
    return NextResponse.json({
      success: false,
      message: "Некорректный JSON в запросе",
    });
  }

  const { email, password } = body;

  if (!process.env.URL_BACK) {
    return NextResponse.json({
      success: false,
      message: "URL_BACK не задан",
    });
  }

  try {
    const params = new URLSearchParams({
      client_id: process.env.CLIENT_ID!,
      client_secret: process.env.CLIENT_SECRET!,
      grant_type: "password",
      scope: "openid offline_access",
      username: email,
      password,
    });

    const res = await fetch(
      `${process.env.URL_BACK}/auth/connect/token`,
      {
        method: "POST",
        body: params,
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      }
    );

    const text = await res.text();
    const data: OpenIdTokenResponse = text ? JSON.parse(text) : {};

    if (!res.ok) {
      if (data.error === "invalid_grant") {
        throw new Error("Неверный логин или пароль");
      }

      throw new Error(
        data.error_description ||
          `Ошибка авторизации (${res.status})`
      );
    }

    if (!data.access_token || !data.expires_in) {
      throw new Error("Бекенд вернул некорректный токен");
    }

    // 🍪 Cookies
    (await cookies()).set(COOKIE_NAMES.ACCESS, data.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: data.expires_in,
      path: "/",
    });

    if (data.refresh_token) {
      (await cookies()).set(COOKIE_NAMES.REFRESH, data.refresh_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
      });
    }

    await fetchAndSyncCurrentUserInfo(data.access_token);

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({
      success: false,
      message:
        error instanceof Error ? error.message : "Неизвестная ошибка",
    });
  }
}
