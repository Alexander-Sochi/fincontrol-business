import { cookies } from "next/headers";
import { COOKIE_NAMES } from "@/lib/cookieNames";
import { NextRequest, NextResponse } from "next/server";

export async function DELETE(req: NextRequest) {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json({ error: "�� �����������" }, { status: 401 });
    }

    const ids = await req.json();

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json(
        { error: "�� ������� ������ ���������������" },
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
        { error: "�� ������� ������� ������ ��������" },
        { status: res.status },
      );
    }

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("API payment calendar DELETE error:", error);
    return NextResponse.json(
      { error: "���������� ������ �������" },
      { status: 500 },
    );
  }
}
