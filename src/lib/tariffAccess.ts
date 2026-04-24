export type TariffCode = "basic" | "marketplace";

const TARIFF_ALIASES: Record<TariffCode, string[]> = {
  basic: ["basic", "базов"],
  marketplace: ["marketplace", "маркетплейс"],
};

export const MARKETPLACE_ONLY_PATHS = [
  "/reports/abc",
  "/reports/data-monitoring",
  "/settings/api-keys",
  "/settings/report-settings",
] as const;

const matchesPath = (pathname: string, targetPath: string) =>
  pathname === targetPath || pathname.startsWith(`${targetPath}/`);

export const normalizeTariffName = (licenseTypeName?: string | null) =>
  licenseTypeName?.trim().toLowerCase() ?? "";

export const resolveTariffCode = (
  licenseTypeName?: string | null,
): TariffCode | null => {
  const normalizedTariffName = normalizeTariffName(licenseTypeName);

  if (!normalizedTariffName) {
    return null;
  }

  for (const [tariffCode, aliases] of Object.entries(TARIFF_ALIASES) as Array<
    [TariffCode, string[]]
  >) {
    if (aliases.some((alias) => normalizedTariffName.includes(alias))) {
      return tariffCode;
    }
  }

  return null;
};

export const hasMarketplaceTariff = (licenseTypeName?: string | null) =>
  resolveTariffCode(licenseTypeName) === "marketplace";

export const isMarketplaceOnlyPath = (pathname: string) =>
  MARKETPLACE_ONLY_PATHS.some((restrictedPath) =>
    matchesPath(pathname, restrictedPath),
  );

export const canAccessPath = (
  pathname: string,
  licenseTypeName?: string | null,
) => !isMarketplaceOnlyPath(pathname) || hasMarketplaceTariff(licenseTypeName);

export const filterLinksByTariff = <T extends { path: string }>(
  links: readonly T[],
  section: string,
  licenseTypeName?: string | null,
) =>
  links.filter((link) =>
    canAccessPath(`/${section}/${link.path}`, licenseTypeName),
  );

export const getSubscriptionUpgradePath = (pathname: string) => {
  const searchParams = new URLSearchParams({
    from: pathname,
  });

  return `/subscription?${searchParams.toString()}`;
};
