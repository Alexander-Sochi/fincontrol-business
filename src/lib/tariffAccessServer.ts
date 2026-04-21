import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { COOKIE_NAMES } from "@/lib/cookieNames";
import { fetchCurrentUserInfo } from "@/lib/currentUserInfo";
import {
  canAccessPath,
  getSubscriptionUpgradePath,
  isMarketplaceOnlyPath,
} from "@/lib/tariffAccess";

export const requireTariffAccess = async (pathname: string) => {
  if (!isMarketplaceOnlyPath(pathname)) {
    return;
  }

  const cookieStore = await cookies();
  const licenseTypeName = cookieStore.get(COOKIE_NAMES.LICENSE_TYPE)?.value;

  if (licenseTypeName) {
    if (!canAccessPath(pathname, licenseTypeName)) {
      redirect(getSubscriptionUpgradePath(pathname));
    }

    return;
  }

  const token = cookieStore.get(COOKIE_NAMES.ACCESS)?.value;

  if (!token) {
    return;
  }

  const currentUserInfo = await fetchCurrentUserInfo(token);

  if (currentUserInfo && !canAccessPath(pathname, currentUserInfo.LicenseTypeName)) {
    redirect(getSubscriptionUpgradePath(pathname));
  }
};
