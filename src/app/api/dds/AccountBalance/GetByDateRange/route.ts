import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAMES } from "@/lib/cookieNames";

export async function GET(req: NextRequest) {
  const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;
  if (!token) {
    return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  }

  const dateFrom = req.nextUrl.searchParams.get("dateFrom");
  const dateTo = req.nextUrl.searchParams.get("dateTo");
  if (!dateFrom || !dateTo) {
    return NextResponse.json({ error: "Даты не указаны" }, { status: 400 });
  }

  const query = new URLSearchParams({ dateFrom, dateTo });
  const accountId = req.nextUrl.searchParams.get("accountId");
  if (accountId) query.set("accountId", accountId);

  try {
    const res = await fetch(
      `${process.env.URL_BACK}/finapi/AccountBalance/GetByDateRange?${query}`,
      { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" },
    );
    if (!res.ok) {
      return NextResponse.json(
        { error: "Не удалось получить остатки по выбранному периоду" },
        { status: res.status },
      );
    }
    return NextResponse.json(await res.json());
  } catch (error) {
    console.error("API DDS GetByDateRange error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 },
    );
  }
}
