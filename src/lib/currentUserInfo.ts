import "server-only";

import { cookies } from "next/headers";

import { COOKIE_NAMES } from "@/lib/cookieNames";

export type CurrentUserInfo = Record<string, unknown> & {
  LicenseDateStop?: string | null;
  LicenseTypeName?: string | null;
};

const getLicenseCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
});

const normalizeCookieValue = (value: unknown) => {
  if (typeof value !== "string") {
    return null;
  }

  const trimmedValue = value.trim();
  return trimmedValue ? trimmedValue : null;
};

export const fetchCurrentUserInfo = async (
  token: string,
): Promise<CurrentUserInfo | null> => {
  if (!process.env.URL_BACK) {
    return null;
  }

  try {
    const response = await fetch(
      `${process.env.URL_BACK}/auth/CreateAccount/GetUserInfo`,
      {
        cache: "no-store",
        headers: {
          Authorization: `Bearer ${token}`,
          accept: "*/*",
        },
      },
    );

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as CurrentUserInfo;
  } catch {
    return null;
  }
};

export const syncCurrentUserLicenseCookies = async (
  currentUserInfo: CurrentUserInfo | null,
) => {
  const cookieStore = await cookies();
  const licenseDateStop = normalizeCookieValue(currentUserInfo?.LicenseDateStop);
  const licenseTypeName = normalizeCookieValue(currentUserInfo?.LicenseTypeName);

  // Middleware reads these cookies, so login/refresh keeps license checks cheap.
  if (licenseDateStop) {
    cookieStore.set(
      COOKIE_NAMES.EXPIRES,
      licenseDateStop,
      getLicenseCookieOptions(),
    );
  } else {
    cookieStore.delete(COOKIE_NAMES.EXPIRES);
  }

  if (licenseTypeName) {
    cookieStore.set(
      COOKIE_NAMES.LICENSE_TYPE,
      licenseTypeName,
      getLicenseCookieOptions(),
    );
  } else {
    cookieStore.delete(COOKIE_NAMES.LICENSE_TYPE);
  }
};

export const fetchAndSyncCurrentUserInfo = async (token: string) => {
  const currentUserInfo = await fetchCurrentUserInfo(token);
  await syncCurrentUserLicenseCookies(currentUserInfo);
  return currentUserInfo;
};
