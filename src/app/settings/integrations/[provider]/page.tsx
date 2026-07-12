import { redirect } from "next/navigation";

import { BANK_OAUTH_PROVIDERS } from "@/lib/bankIntegrationApi";

type IntegrationRedirectPageProps = {
  params: Promise<{
    provider: string;
  }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

function appendSearchParam(
  searchParams: URLSearchParams,
  key: string,
  value: string | string[] | undefined,
) {
  if (Array.isArray(value)) {
    value.forEach((item) => searchParams.append(key, item));
    return;
  }

  if (typeof value === "string") {
    searchParams.set(key, value);
  }
}

function isKnownBankProvider(provider: string) {
  return BANK_OAUTH_PROVIDERS.includes(
    provider as (typeof BANK_OAUTH_PROVIDERS)[number],
  );
}

export default async function IntegrationRedirectPage({
  params,
  searchParams,
}: IntegrationRedirectPageProps) {
  const { provider } = await params;
  const resolvedSearchParams = await searchParams;
  const nextSearchParams = new URLSearchParams();

  if (resolvedSearchParams) {
    Object.entries(resolvedSearchParams).forEach(([key, value]) => {
      appendSearchParam(nextSearchParams, key, value);
    });
  }

  if (isKnownBankProvider(provider)) {
    nextSearchParams.set("bank", provider);
  }

  const nextSearch = nextSearchParams.toString();

  redirect(
    `/settings/integrations/tbank${nextSearch ? `?${nextSearch}` : ""}`,
  );
}
