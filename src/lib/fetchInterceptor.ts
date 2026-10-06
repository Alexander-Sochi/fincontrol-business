"use client";

interface CustomRequestInit extends RequestInit {
  skipAuthRefresh?: boolean;
}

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

const AUTH_REFRESH_STATUSES = new Set([401, 403]);

const originalFetch =
  typeof window !== "undefined" ? window.fetch.bind(window) : fetch;

const getRequestUrl = (input: RequestInfo | URL) => {
  if (input instanceof URL) {
    return input.pathname;
  }

  if (typeof input === "string") {
    return input;
  }

  return input.url;
};

const getFetchInput = (input: RequestInfo | URL) =>
  input instanceof Request ? input.clone() : input;

async function refreshAccessToken(): Promise<boolean> {
  try {
    // Use the original fetch here so the refresh call does not re-enter itself.
    const response = await originalFetch("/api/auth/refreshToken", {
      method: "GET",
      credentials: "same-origin",
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      if (response.status === 401 && typeof window !== "undefined") {
        window.location.href = "/login";
      }

      return false;
    }

    return true;
  } catch (error) {
    console.error("Error refreshing token:", error);
    return false;
  }
}

const customFetch = async (
  input: RequestInfo | URL,
  init?: CustomRequestInit,
): Promise<Response> => {
  const url = getRequestUrl(input);
  const isStaticResource = staticPaths.some(
    (path) => url.includes(path) || url.endsWith(path),
  );
  const isRefreshRequest = url.includes("/api/auth/refreshToken");

  const requestInit: CustomRequestInit = {
    ...init,
    credentials: init?.credentials ?? "same-origin",
  };

  const response = await originalFetch(getFetchInput(input), requestInit);

  if (
    isStaticResource ||
    isRefreshRequest ||
    requestInit.skipAuthRefresh ||
    !AUTH_REFRESH_STATUSES.has(response.status)
  ) {
    return response;
  }

  const refreshSuccess = await refreshAccessToken();

  if (!refreshSuccess) {
    return response;
  }

  // Retry once after the cookie is refreshed; skipAuthRefresh prevents loops.
  const retryInit: CustomRequestInit = {
    ...requestInit,
    skipAuthRefresh: true,
  };

  return originalFetch(getFetchInput(input), retryInit as RequestInit);
};

if (typeof window !== "undefined") {
  window.fetch = customFetch;
}

export default customFetch;
