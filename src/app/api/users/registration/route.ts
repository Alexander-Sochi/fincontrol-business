import { cookies } from "next/headers";
import { COOKIE_NAMES } from "@/lib/cookieNames";
import { NextResponse } from "next/server";
import { NewUser } from "@/types/types";
import { registrationEmailSchema } from "@/lib/registrationValidation";

export async function POST(req: Request) {
  let newUserData: NewUser;

  try {
    newUserData = (await req.json()) as NewUser;
  } catch {
    return NextResponse.json(
      { success: false, message: "Некорректный JSON в запросе" },
      { status: 400 },
    );
  }

  const parsedEmail = registrationEmailSchema.safeParse(newUserData?.email);

  if (!parsedEmail.success) {
    return NextResponse.json(
      {
        success: false,
        message:
          parsedEmail.error.issues[0]?.message ??
          "Укажите корректный адрес российской почты",
      },
      { status: 400 },
    );
  }

  const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

  try {
    const params = JSON.stringify({
      email: parsedEmail.data,
      firstName: newUserData.firstName,
      lastName: newUserData.lastName,
      password: newUserData.password,
      role: newUserData.role,
    });

    const res = await fetch(
      `${process.env.URL_BACK}/auth/CreateAccount/RegisterChild`,
      {
        method: "POST",
        body: params,
        headers: {
          "Content-Type": "application/json",
          authorization: `Bearer ${token}`,
        },
      },
    );

    if (!res.ok) {
      if (res.status === 409) {
        throw new Error("Пользователь с такой почтой уже существует" as string);
      }
      if (res.status === 400) {
        throw new Error(
          "При регистрации использованы некорректные данные" as string,
        );
      }
      if (res.status === 401) {
        return NextResponse.redirect(new URL("/login", req.url));
      }
      throw new Error("Неизвестная ошибка при регистрации" as string);
    }

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    return NextResponse.json({
      success: false,
      message: error instanceof Error ? error.message : "",
    });
  }
}
