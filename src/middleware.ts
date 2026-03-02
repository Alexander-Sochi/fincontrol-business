import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAMES } from '@/lib/cookieNames';

const protectedPages: string[] = [
  "/settings",
  "/data-input",
  "/reports",
  "/knowledge-base",
];

const protectedPagesWithExpiredLicense: string[] = [
  "/settings/articles",
  "/data-input",
  "/reports",
  "/knowledge-base",
];

const publicPaths = [
  '/login',
  '/register',
  '/reset-password',
  '/api/auth/login',
  '/api/auth/registration',
];

const staticPaths = [
  '/icons/',
  '/images/',
  '/assets/',
  '.svg',
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.ico'
];

export async function middleware(req: NextRequest) {
  const isStaticResource = staticPaths.some(path =>
    req.nextUrl.pathname.includes(path) || req.nextUrl.pathname.endsWith(path)
  );

  if (isStaticResource) {
    return NextResponse.next();
  }

  const token = req.cookies.get(COOKIE_NAMES.ACCESS)?.value;
  const refreshToken = req.cookies.get(COOKIE_NAMES.REFRESH)?.value;
  const licenseDateStop = req.cookies.get(COOKIE_NAMES.EXPIRES)?.value;

  const isPublicPath = publicPaths.some(path => req.nextUrl.pathname.startsWith(path));

  if (isPublicPath && token && refreshToken) {
    return NextResponse.redirect(new URL("/settings/profile", req.url));
  }

  if (isPublicPath) {
    return NextResponse.next();
  }

  if (!token && refreshToken) {
    const url = req.nextUrl.clone();
    url.pathname = "/api/auth/refreshToken";
    url.searchParams.set("next", req.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  if (!token && !refreshToken && protectedPages.find((p) => req.nextUrl.pathname.startsWith(p))) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("from", req.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (!token && !refreshToken) {
    return NextResponse.next();
  }

  if (token && refreshToken) {
    const res = NextResponse.next();
    res.headers.set("authorization", `Bearer ${token}`);

    if (
      licenseDateStop &&
      new Date(licenseDateStop) < new Date() &&
      protectedPagesWithExpiredLicense.find((p) =>
        req.nextUrl.pathname.startsWith(p),
      )
    ) {
      return NextResponse.redirect(new URL("/subscription", req.url));
    }
    // TODO: проверить нужен ли редирект, если у юзера есть лицензия, но он пытается перейти на /subscription
    return res;
  }

  const loginUrl = new URL("/login", req.url);
  loginUrl.searchParams.set("from", req.nextUrl.pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|.*\\.png$).*)"],
};
