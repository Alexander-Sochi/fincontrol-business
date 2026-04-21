import { cookies } from "next/headers";
import {  NextResponse } from "next/server";
import { COOKIE_NAMES } from '@/lib/cookieNames';

export async function POST() {
  try {

    (await cookies()).delete(COOKIE_NAMES.ACCESS);
    (await cookies()).delete(COOKIE_NAMES.REFRESH);
    (await cookies()).delete(COOKIE_NAMES.EXPIRES);
    (await cookies()).delete(COOKIE_NAMES.LICENSE_TYPE);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Logout error:', error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
