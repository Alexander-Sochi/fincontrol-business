import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAMES } from "@/lib/cookieNames";
import {
  canAccessPath,
  getSubscriptionUpgradePath,
} from "@/lib/tariffAccess";

const protectedPages: string[] = [
  "/desktop",
  "/planning",
  "/settings",
  "/data-input",
  "/reports",
  "/knowledge-base",
  "/ai-financier",
];

const protectedPagesWithExpiredLicense: string[] = [
  "/desktop",
  "/planning",
  "/settings/articles",
  "/data-input",
  "/reports",
  "/knowledge-base",
  "/ai-financier",
];

const publicPaths = [
  "/login",
  "/register",
  "/reset-password",
  "/api/auth/login",
  "/api/auth/registration",
];

const staticPaths = [
  "/icons/",
  "/images/",
  "/assets/",
  ".svg",
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".ico",
];

export async function proxy(req: NextRequest) {
  const isStaticResource = staticPaths.some(
    (path) =>
      req.nextUrl.pathname.includes(path) ||
      req.nextUrl.pathname.endsWith(path),
  );

  if (isStaticResource) {
    return NextResponse.next();
  }

  const token = req.cookies.get(COOKIE_NAMES.ACCESS)?.value;
  const refreshToken = req.cookies.get(COOKIE_NAMES.REFRESH)?.value;
  const licenseDateStop = req.cookies.get(COOKIE_NAMES.EXPIRES)?.value;
  const licenseTypeName = req.cookies.get(COOKIE_NAMES.LICENSE_TYPE)?.value;

  // Auth pages should stay available even when the user has no valid cookies.
  const isPublicPath = publicPaths.some((path) =>
    req.nextUrl.pathname.startsWith(path),
  );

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

  if (
    !token &&
    !refreshToken &&
    protectedPages.find((page) => req.nextUrl.pathname.startsWith(page))
  ) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("from", req.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (!token && !refreshToken) {
    return NextResponse.next();
  }

  if (
    token &&
    refreshToken &&
    licenseTypeName &&
    !canAccessPath(req.nextUrl.pathname, licenseTypeName)
  ) {
    return NextResponse.redirect(
      new URL(getSubscriptionUpgradePath(req.nextUrl.pathname), req.url),
    );
  }

  if (
    token &&
    refreshToken &&
    licenseDateStop &&
    new Date(licenseDateStop) < new Date() &&
    protectedPagesWithExpiredLicense.find((page) =>
      req.nextUrl.pathname.startsWith(page),
    )
  ) {
    // Profile and subscription screens stay open so the user can renew access.
    return NextResponse.redirect(new URL("/subscription", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|.*\\.png$).*)"],
};
