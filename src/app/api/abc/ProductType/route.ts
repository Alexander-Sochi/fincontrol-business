import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { COOKIE_NAMES } from "@/lib/cookieNames";

const ERRORS = {
  missingDates:
    "\u041d\u0435 \u0443\u043a\u0430\u0437\u0430\u043d\u044b \u043e\u0431\u044f\u0437\u0430\u0442\u0435\u043b\u044c\u043d\u044b\u0435 \u043f\u0430\u0440\u0430\u043c\u0435\u0442\u0440\u044b dateFrom/dateTo",
  abcData:
    "\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043f\u043e\u043b\u0443\u0447\u0438\u0442\u044c \u0434\u0430\u043d\u043d\u044b\u0435 ABC",
  server:
    "\u0412\u043d\u0443\u0442\u0440\u0435\u043d\u043d\u044f\u044f \u043e\u0448\u0438\u0431\u043a\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u0430",
} as const;

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);

    const tax = searchParams.get("tax") ?? "0";
    const kpiManager = searchParams.get("kpiManager") ?? "0";
    const view = searchParams.get("view") ?? "Default";

    const headers = Object.fromEntries(req.headers);
    const dateFrom = headers["datefrom"];
    const dateTo = headers["dateto"];

    if (!dateFrom || !dateTo) {
      return NextResponse.json(
        { error: ERRORS.missingDates },
        { status: 400 },
      );
    }

    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;
    if (!token) {
      return NextResponse.json({ error: "Not authorized" }, { status: 401 });
    }

    if (!process.env.URL_BACK) {
      return NextResponse.json(
        { error: "Backend URL not defined" },
        { status: 500 },
      );
    }

    const backendUrl = `${process.env.URL_BACK}/finapi/ABC/ProductType?tax=${tax}&kpiManager=${kpiManager}&view=${view}`;

    const res = await fetch(backendUrl, {
      method: "GET",
      headers: {
        datefrom: dateFrom,
        dateto: dateTo,
        Authorization: `Bearer ${token}`,
        accept: "*/*",
      },
    });

    if (!res.ok) {
      const text = await res.text();
      console.error("[API ABC] Backend error:", text);
      return NextResponse.json(
        { error: ERRORS.abcData, details: text },
        { status: res.status },
      );
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("[API ABC] Server error:", error);
    return NextResponse.json({ error: ERRORS.server }, { status: 500 });
  }
}
