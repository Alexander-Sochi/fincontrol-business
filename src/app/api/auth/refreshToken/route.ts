import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAMES } from '@/lib/cookieNames';

export async function GET(req: NextRequest) {
  const refresh_token = (await cookies()).get(COOKIE_NAMES.REFRESH)?.value;

  if (!refresh_token) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  try {
    const params = new URLSearchParams({
      client_id: process.env.CLIENT_ID as string,
      client_secret: process.env.CLIENT_SECRET as string,
      grant_type: "refresh_token",
      refresh_token,
    });

    const res = await fetch(`${process.env.URL_BACK}/auth/connect/token`, {
      method: "POST",
      body: params,
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
    });

    if (!res.ok) {
      (await cookies()).delete(COOKIE_NAMES.ACCESS);
      (await cookies()).delete(COOKIE_NAMES.REFRESH);
      (await cookies()).delete(COOKIE_NAMES.EXPIRES);
      throw new Error("Не удалось обновить токен" as string);
    }

    const data = await res.json();

    (await cookies()).set(COOKIE_NAMES.ACCESS, data.access_token, {
      maxAge: data.expires_in,
    });

    (await cookies()).set(COOKIE_NAMES.REFRESH, data.refresh_token);

    const nextUrl = req.nextUrl.searchParams.get("next") || "/";
    return NextResponse.redirect(new URL(nextUrl, req.url));
  } catch {
    return NextResponse.redirect(new URL("/login", req.url));
  }
}
