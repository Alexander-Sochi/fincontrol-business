import { NextResponse } from "next/server";

import {
  extractRegistrationValidationErrors,
  flattenRegistrationValidationErrors,
  getRegistrationErrorMessage,
  registrationRequestSchema,
  type RegistrationApiResponse,
} from "@/lib/registrationValidation";

const parsePayload = (rawPayload: string) => {
  const payload = rawPayload.trim();

  if (!payload) {
    return null;
  }

  try {
    return JSON.parse(payload);
  } catch {
    return payload;
  }
};

export async function POST(req: Request) {
  let body: unknown;

  try {
    body = await req.json();
  } catch {
    return NextResponse.json<RegistrationApiResponse>(
      {
        success: false,
        message: "Некорректный JSON в запросе",
      },
      { status: 400 },
    );
  }

  const parsedBody = registrationRequestSchema.safeParse(body);

  if (!parsedBody.success) {
    return NextResponse.json<RegistrationApiResponse>(
      {
        success: false,
        message: "Исправьте ошибки в форме и попробуйте снова",
        errors: flattenRegistrationValidationErrors(parsedBody.error),
      },
      { status: 400 },
    );
  }

  if (!process.env.URL_BACK) {
    return NextResponse.json<RegistrationApiResponse>(
      {
        success: false,
        message: "Сервис регистрации временно недоступен. Попробуйте позже.",
      },
      { status: 500 },
    );
  }

  const { email, firstName, lastName, companyName, phoneNumber, password } =
    parsedBody.data;

  try {
    const res = await fetch(
      `${process.env.URL_BACK}/auth/CreateAccount/Register`,
      {
        method: "POST",
        body: JSON.stringify({
          email,
          firstName,
          lastName,
          companyName,
          phoneNumber,
          password,
        }),
        headers: {
          "Content-Type": "application/json",
        },
      },
    );

    if (!res.ok) {
      const rawPayload = await res.text();
      const payload = parsePayload(rawPayload);
      const validationErrors = extractRegistrationValidationErrors(payload);

      if (res.status === 409) {
        return NextResponse.json<RegistrationApiResponse>(
          {
            success: false,
            message:
              "Пользователь с таким email уже существует. Укажите другой email или войдите в аккаунт",
            errors: {
              email:
                "Этот email уже зарегистрирован. Укажите другой email или войдите в аккаунт",
            },
          },
          { status: 409 },
        );
      }

      if (res.status === 400) {
        return NextResponse.json<RegistrationApiResponse>(
          {
            success: false,
            message:
              Object.keys(validationErrors).length > 0
                ? "Исправьте ошибки в форме и попробуйте снова"
                : getRegistrationErrorMessage(
                    payload,
                    "При регистрации использованы некорректные данные",
                  ),
            errors:
              Object.keys(validationErrors).length > 0
                ? validationErrors
                : undefined,
          },
          { status: 400 },
        );
      }

      return NextResponse.json<RegistrationApiResponse>(
        {
          success: false,
          message: getRegistrationErrorMessage(
            payload,
            `Ошибка регистрации (${res.status})`,
          ),
        },
        { status: res.status },
      );
    }

    return NextResponse.json<RegistrationApiResponse>({
      success: true,
    });
  } catch (error) {
    console.error("API registration error:", error);

    return NextResponse.json<RegistrationApiResponse>(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Неизвестная ошибка при регистрации",
      },
      { status: 500 },
    );
  }
}
