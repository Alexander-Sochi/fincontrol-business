import { NextResponse } from "next/server";

import { proxyBankOAuthRequest } from "../../shared";

type RouteParams = {
  params: Promise<{
    provider: string;
    action: string;
  }>;
};

export async function GET(_req: Request, { params }: RouteParams) {
  const { provider, action } = await params;

  if (action !== "status" && action !== "connect") {
    return NextResponse.json(
      { error: "Действие для подключения банка не найдено." },
      { status: 404 },
    );
  }

  try {
    return await proxyBankOAuthRequest(provider, action, { method: "GET" });
  } catch (error) {
    console.error("GET bank OAuth error:", error);
    return NextResponse.json(
      { error: "Не удалось выполнить действие. Попробуйте позже." },
      { status: 500 },
    );
  }
}

export async function DELETE(_req: Request, { params }: RouteParams) {
  const { provider, action } = await params;

  if (action !== "disconnect") {
    return NextResponse.json(
      { error: "Действие для подключения банка не найдено." },
      { status: 404 },
    );
  }

  try {
    return await proxyBankOAuthRequest(provider, action, { method: "DELETE" });
  } catch (error) {
    console.error("DELETE bank OAuth error:", error);
    return NextResponse.json(
      { error: "Не удалось отключить банк. Попробуйте позже." },
      { status: 500 },
    );
  }
}
