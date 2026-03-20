import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { COOKIE_NAMES } from "@/lib/cookieNames";

const AUTOMATION_RULES_BASE = `${process.env.URL_BACK}/finapi/automation-rules`;

const readBackendPayload = async (response: Response) => {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return response.json().catch(() => null);
  }

  return response.text().catch(() => null);
};

const getErrorMessage = (payload: unknown, fallback: string) => {
  if (payload && typeof payload === "object") {
    if ("error" in payload && typeof payload.error === "string") {
      return payload.error;
    }

    if ("message" in payload && typeof payload.message === "string") {
      return payload.message;
    }
  }

  if (typeof payload === "string" && payload.trim()) {
    if (
      payload.trim().startsWith("<!DOCTYPE html") ||
      payload.trim().startsWith("<html")
    ) {
      return fallback;
    }

    return payload;
  }

  return fallback;
};

export const proxyAutomationRulesRequest = async (
  path: string,
  init: RequestInit,
  fallbackError: string,
) => {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json(
        {
          error:
            "\u041d\u0435 \u0430\u0432\u0442\u043e\u0440\u0438\u0437\u043e\u0432\u0430\u043d",
        },
        { status: 401 },
      );
    }

    const headers = new Headers(init.headers);
    headers.set("Authorization", `Bearer ${token}`);

    if (init.body && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    const response = await fetch(`${AUTOMATION_RULES_BASE}${path}`, {
      ...init,
      headers,
      cache: "no-store",
    });

    const payload = await readBackendPayload(response);

    if (!response.ok) {
      return NextResponse.json(
        {
          error: getErrorMessage(payload, fallbackError),
          details:
            typeof payload === "string" && payload.startsWith("<!DOCTYPE html")
              ? undefined
              : payload,
        },
        { status: response.status },
      );
    }

    if (payload === null || payload === "") {
      return new NextResponse(null, { status: response.status });
    }

    if (typeof payload === "string") {
      return NextResponse.json(
        { error: fallbackError, details: undefined },
        { status: 502 },
      );
    }

    return NextResponse.json(payload, { status: response.status });
  } catch (error) {
    console.error("Automation rules proxy error:", error);
    return NextResponse.json(
      {
        error:
          "\u0412\u043d\u0443\u0442\u0440\u0435\u043d\u043d\u044f\u044f \u043e\u0448\u0438\u0431\u043a\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u0430",
      },
      { status: 500 },
    );
  }
};
