import ApiKeysSettingsScreen from "./ApiKeysSettingsScreen";
import { cookies } from "next/headers";

import { COOKIE_NAMES } from "@/lib/cookieNames";
import { buildFinancialApiUrl } from "@/lib/financialApi";
import { requireTariffAccess } from "@/lib/tariffAccessServer";
import type { ApiKeysDataOzon, ApiKeysDataWb } from "@/types/types";

export const dynamic = "force-dynamic";

function normalizeWildberriesPayload(payload: unknown): ApiKeysDataWb | null {
  const rawItems = Array.isArray(payload) ? payload : payload ? [payload] : [];

  for (const item of rawItems) {
    if (!item || typeof item !== "object") {
      continue;
    }

    const candidate = item as Partial<ApiKeysDataWb> & {
      id?: string | number;
      wildberriesToken?: string;
    };

    if (candidate.isDeleted) {
      continue;
    }

    return {
      id: String(candidate.id ?? ""),
      name: typeof candidate.name === "string" ? candidate.name : "",
      token:
        typeof candidate.token === "string"
          ? candidate.token
          : typeof candidate.wildberriesToken === "string"
            ? candidate.wildberriesToken
            : "",
      expiryDate:
        typeof candidate.expiryDate === "string" ? candidate.expiryDate : null,
      isDeleted: candidate.isDeleted ?? false,
      companyId:
        typeof candidate.companyId === "string" ? candidate.companyId : "",
      createdDate:
        typeof candidate.createdDate === "string" ? candidate.createdDate : null,
      wildberriesTokenId:
        typeof candidate.wildberriesTokenId === "string"
          ? candidate.wildberriesTokenId
          : null,
      wildberriesSellerId:
        typeof candidate.wildberriesSellerId === "string"
          ? candidate.wildberriesSellerId
          : null,
      tokenType:
        typeof candidate.tokenType === "string" ? candidate.tokenType : null,
      tokenFor:
        typeof candidate.tokenFor === "string" ? candidate.tokenFor : null,
      isTest:
        typeof candidate.isTest === "boolean" ? candidate.isTest : null,
      isReadOnly:
        typeof candidate.isReadOnly === "boolean" ? candidate.isReadOnly : null,
      accessMask:
        typeof candidate.accessMask === "number" ? candidate.accessMask : null,
      accessLevel:
        typeof candidate.accessLevel === "string" ? candidate.accessLevel : null,
      tokenCreatedAt:
        typeof candidate.tokenCreatedAt === "string"
          ? candidate.tokenCreatedAt
          : null,
      tokenCategories: Array.isArray(candidate.tokenCategories)
        ? candidate.tokenCategories.filter(
            (category): category is string => typeof category === "string",
          )
        : [],
      isTokenActive: Boolean(candidate.isTokenActive),
      tokenStatus:
        typeof candidate.tokenStatus === "string" ? candidate.tokenStatus : "",
      testContourStatus:
        typeof candidate.testContourStatus === "string"
          ? candidate.testContourStatus
          : "",
    };
  }

  return null;
}

function normalizeOzonPayload(payload: unknown): ApiKeysDataOzon | null {
  const rawItems = Array.isArray(payload) ? payload : payload ? [payload] : [];

  for (const item of rawItems) {
    if (!item || typeof item !== "object") {
      continue;
    }

    const candidate = item as
      | (Partial<ApiKeysDataOzon> & {
          id?: string | number;
          client_id?: string;
          apiKey?: string;
        })
      | null;

    if (!candidate || candidate.isDeleted) {
      continue;
    }

    return {
      id: String(candidate.id ?? ""),
      name: typeof candidate.name === "string" ? candidate.name : "",
      key:
        typeof candidate.key === "string"
          ? candidate.key
          : typeof candidate.apiKey === "string"
            ? candidate.apiKey
            : "",
      clientId:
        typeof candidate.clientId === "string"
          ? candidate.clientId
          : typeof candidate.client_id === "string"
            ? candidate.client_id
            : "",
      isDeleted: Boolean(candidate.isDeleted),
    };
  }

  return null;
}

async function fetchMarketplaceKey<T>(
  url: string,
  token: string,
  normalize: (payload: unknown) => T | null,
) {
  try {
    const response = await fetch(url, {
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (response.status === 204 || response.status === 404 || !response.ok) {
      return null;
    }

    return normalize(await response.json());
  } catch (error) {
    console.error("ApiKeysPage initial fetch error:", error);
    return null;
  }
}

export default async function ApiKeysPage() {
  await requireTariffAccess("/settings/api-keys");

  const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

  const [initialWildberries, initialOzon] =
    token
      ? await Promise.all([
          fetchMarketplaceKey(
            buildFinancialApiUrl("/AuthTokensWB/Get"),
            token,
            normalizeWildberriesPayload,
          ),
          fetchMarketplaceKey(
            buildFinancialApiUrl("/AuthTokensOzon"),
            token,
            normalizeOzonPayload,
          ),
        ])
      : [null, null];

  return (
    <ApiKeysSettingsScreen
      initialWildberries={initialWildberries}
      initialOzon={initialOzon}
    />
  );
}
