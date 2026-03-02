import { cookies } from "next/headers";
import { COOKIE_NAMES } from '@/lib/cookieNames';
import { NextResponse } from "next/server";

export async function GET() {

  const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

  const res = await fetch(`${process.env.URL_BACK}/auth/CreateRole/GetRoles`, {
    method: "GET",
    headers: {
      authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    return NextResponse.json({ success: false });
  }

  const data = await res.json();
  return NextResponse.json({ success: true, data });
}
