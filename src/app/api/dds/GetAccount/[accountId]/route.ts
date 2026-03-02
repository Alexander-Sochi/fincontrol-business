import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAMES } from '@/lib/cookieNames';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ accountId: string }> }
) {
  try {
    const { accountId } = await params;

    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json(
        { error: "Не авторизован" },
        { status: 401 }
      );
    }

    if (!accountId) {
      return NextResponse.json(
        { error: "ID счета не указан" },
        { status: 400 }
      );
    }

    const headers = {
      'Authorization': `Bearer ${token}`,
      'account': accountId,
      'Content-Type': 'application/json'
    };

    const res = await fetch(`${process.env.URL_BACK}/finapi/DDS/GetAccount`, {
      headers: headers
    });

    if (!res.ok) {
      console.error('Response error:', res.statusText);
      return NextResponse.json(
        { error: "Не удалось получить данные DDS" },
        { status: res.status }
      );
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("API DDS GetAccount error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 }
    );
  }
} 