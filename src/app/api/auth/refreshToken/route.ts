import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAMES } from "@/lib/cookieNames";

import { fetchAndSyncCurrentUserInfo } from "@/lib/currentUserInfo";

const MESSAGES = {
  missingRefreshToken:
    "\u041d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d refresh token",
  refreshFailed:
    "\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043e\u0431\u043d\u043e\u0432\u0438\u0442\u044c \u0442\u043e\u043a\u0435\u043d",
} as const;

const getCookieOptions = (maxAge?: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  ...(typeof maxAge === "number" ? { maxAge } : {}),
});

const clearAuthCookies = async () => {
  const cookieStore = await cookies();

  cookieStore.delete(COOKIE_NAMES.ACCESS);
  cookieStore.delete(COOKIE_NAMES.REFRESH);
  cookieStore.delete(COOKIE_NAMES.EXPIRES);
  cookieStore.delete(COOKIE_NAMES.LICENSE_TYPE);
};

const isJsonRequest = (req: NextRequest) =>
  req.headers.get("accept")?.includes("application/json") ?? false;

const jsonOrRedirect = (
  req: NextRequest,
  body: Record<string, unknown>,
  redirectPath: string,
  status = 200,
) => {
  if (isJsonRequest(req)) {
    return NextResponse.json(body, { status });
  }

  return NextResponse.redirect(new URL(redirectPath, req.url));
};

export async function GET(req: NextRequest) {
  const refreshToken = (await cookies()).get(COOKIE_NAMES.REFRESH)?.value;

  if (!refreshToken) {
    return jsonOrRedirect(
      req,
      { success: false, message: MESSAGES.missingRefreshToken },
      "/login",
      401,
    );
  }

  try {
    const params = new URLSearchParams({
      client_id: process.env.CLIENT_ID as string,
      client_secret: process.env.CLIENT_SECRET as string,
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    });

    const res = await fetch(`${process.env.URL_BACK}/auth/connect/token`, {
      method: "POST",
      body: params,
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      cache: "no-store",
    });

    if (!res.ok) {
      await clearAuthCookies();

      return jsonOrRedirect(
        req,
        { success: false, message: MESSAGES.refreshFailed },
        "/login",
        401,
      );
    }

    const data = await res.json();
    const cookieStore = await cookies();

    cookieStore.set(
      COOKIE_NAMES.ACCESS,
      data.access_token,
      getCookieOptions(data.expires_in),
    );

    cookieStore.set(
      COOKIE_NAMES.REFRESH,
      data.refresh_token ?? refreshToken,
      getCookieOptions(),
    );

    if (data.license_date_stop) {
      cookieStore.set(
        COOKIE_NAMES.EXPIRES,
        data.license_date_stop,
        getCookieOptions(),
      );
    }

    await fetchAndSyncCurrentUserInfo(data.access_token);

    if (isJsonRequest(req)) {
      return NextResponse.json({ success: true });
    }

    const nextUrl = req.nextUrl.searchParams.get("next") || "/";
    return NextResponse.redirect(new URL(nextUrl, req.url));
  } catch {
    await clearAuthCookies();

    return jsonOrRedirect(
      req,
      { success: false, message: MESSAGES.refreshFailed },
      "/login",
      401,
    );
  }
}
