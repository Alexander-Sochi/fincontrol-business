import { cookies } from "next/headers";
import { COOKIE_NAMES } from "@/lib/cookieNames";
import { NextRequest, NextResponse } from "next/server";

const ERRORS = {
  unauthorized: "\u041d\u0435 \u0430\u0432\u0442\u043e\u0440\u0438\u0437\u043e\u0432\u0430\u043d",
  missingIds:
    "\u041d\u0435 \u043f\u0435\u0440\u0435\u0434\u0430\u043d \u0441\u043f\u0438\u0441\u043e\u043a \u0438\u0434\u0435\u043d\u0442\u0438\u0444\u0438\u043a\u0430\u0442\u043e\u0440\u043e\u0432",
  deleteFailed:
    "\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u0443\u0434\u0430\u043b\u0438\u0442\u044c \u0432\u044b\u0431\u0440\u0430\u043d\u043d\u044b\u0435 \u043f\u043b\u0430\u0442\u0435\u0436\u0438",
  server:
    "\u0412\u043d\u0443\u0442\u0440\u0435\u043d\u043d\u044f\u044f \u043e\u0448\u0438\u0431\u043a\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u0430",
} as const;

export async function DELETE(req: NextRequest) {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json({ error: ERRORS.unauthorized }, { status: 401 });
    }

    const ids = await req.json();

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json(
        { error: ERRORS.missingIds },
        { status: 400 },
      );
    }

    const res = await fetch(
      `${process.env.URL_BACK}/finapi/PaymentCalendar/DeletePayments`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(ids),
      },
    );

    if (!res.ok) {
      return NextResponse.json(
        { error: ERRORS.deleteFailed },
        { status: res.status },
      );
    }

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("API payment calendar DELETE error:", error);
    return NextResponse.json({ error: ERRORS.server }, { status: 500 });
  }
}
