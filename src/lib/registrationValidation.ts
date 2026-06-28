import { z } from "zod";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAME_PATTERN = /^[\p{L}\s'-]+$/u;
const PASSWORD_SPECIAL_CHAR_PATTERN =
  /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/;

// This allowlist is intentionally hard-coded: registration must not depend on
// a client-controlled value or an environment variable that can be omitted.
const ALLOWED_RUSSIAN_EMAIL_DOMAINS = Object.freeze([
  "yandex.ru",
  "ya.ru",
  "mail.ru",
  "inbox.ru",
  "list.ru",
  "bk.ru",
  "internet.ru",
  "xmail.ru",
  "rambler.ru",
] as const);

const ALLOWED_RUSSIAN_EMAIL_DOMAIN_SET: ReadonlySet<string> = new Set(
  ALLOWED_RUSSIAN_EMAIL_DOMAINS,
);

export const RUSSIAN_EMAIL_REQUIREMENT_MESSAGE =
  "Для регистрации используйте адрес российской почты: Яндекс, Mail или Рамблер (например, name@yandex.ru)";

export const isAllowedRussianRegistrationEmail = (value: string) => {
  const email = value.trim();
  const atIndex = email.lastIndexOf("@");

  if (atIndex === -1) {
    return false;
  }

  const domain = email.slice(atIndex + 1).toLowerCase();

  return ALLOWED_RUSSIAN_EMAIL_DOMAIN_SET.has(domain);
};

const addIssue = (ctx: z.RefinementCtx, message: string) => {
  ctx.addIssue({
    code: z.ZodIssueCode.custom,
    message,
  });
};

const formatList = (items: string[]) => {
  if (items.length === 1) {
    return items[0];
  }

  if (items.length === 2) {
    return `${items[0]} и ${items[1]}`;
  }

  return `${items.slice(0, -1).join(", ")} и ${items.at(-1)}`;
};

const createNameSchema = (
  requiredMessage: string,
  fieldName: string,
  maxLength = 60,
) =>
  z.string().trim().superRefine((value, ctx) => {
    if (!value) {
      addIssue(ctx, requiredMessage);
      return;
    }

    if (value.length > maxLength) {
      addIssue(
        ctx,
        `Поле "${fieldName}" должно содержать не более ${maxLength} символов`,
      );
      return;
    }

    if (!NAME_PATTERN.test(value)) {
      addIssue(
        ctx,
        `Поле "${fieldName}" может содержать только буквы, пробел, дефис и апостроф`,
      );
    }
  });

const companyNameSchema = z
  .string()
  .trim()
  .max(120, "Название компании должно содержать не более 120 символов");

const optionalCompanyNameSchema = z
  .string()
  .trim()
  .max(120, "Название компании должно содержать не более 120 символов")
  .optional()
  .transform((value) => value ?? "");

const getPhoneFormValidationMessage = (value: string) => {
  const digits = value.replace(/\D/g, "");

  if (!digits) {
    return "Укажите телефон";
  }

  if (digits.length !== 10) {
    return "Введите телефон полностью в формате (900) 123-45-67";
  }

  return null;
};

const getPhoneRequestValidationMessage = (value: string) => {
  const digits = value.replace(/\D/g, "");

  if (!digits) {
    return "Телефон не передан";
  }

  if (digits.length !== 11 || !digits.startsWith("7")) {
    return "Телефон должен быть в формате 7XXXXXXXXXX";
  }

  return null;
};

export const getEmailValidationMessage = (value: string) => {
  const email = value.trim();

  if (!email) {
    return "Укажите email, например ivan@example.com";
  }

  if (email.startsWith("@")) {
    return "Укажите часть email до символа @, например ivan@yandex.ru";
  }

  const firstAtIndex = email.indexOf("@");

  if (firstAtIndex === -1) {
    return "Добавьте символ @, например ivan@example.com";
  }

  if (email.indexOf("@", firstAtIndex + 1) !== -1) {
    return "В email должен быть только один символ @";
  }

  const localPart = email.slice(0, firstAtIndex);
  const domainPart = email.slice(firstAtIndex + 1);

  if (!localPart) {
    return "Укажите часть email до символа @, например ivan@yandex.ru";
  }

  if (!domainPart) {
    return "Укажите домен после символа @, например yandex.ru";
  }

  if (domainPart.startsWith(".") || domainPart.endsWith(".")) {
    return "Проверьте домен после @, например yandex.ru";
  }

  if (!domainPart.includes(".")) {
    return "Укажите домен полностью, например yandex.ru";
  }

  if (!EMAIL_PATTERN.test(email)) {
    return "Проверьте email. Используйте формат name@example.com";
  }

  if (!isAllowedRussianRegistrationEmail(email)) {
    return RUSSIAN_EMAIL_REQUIREMENT_MESSAGE;
  }

  return null;
};

export const getPasswordValidationMessage = (value: string) => {
  if (!value) {
    return "Придумайте пароль";
  }

  const issues: string[] = [];

  if (value.length < 6) {
    issues.push("минимум 6 символов");
  }

  if (value.length > 20) {
    issues.push("не более 20 символов");
  }

  const missingParts: string[] = [];

  if (!/[a-z]/.test(value)) {
    missingParts.push("строчную букву");
  }

  if (!/[A-Z]/.test(value)) {
    missingParts.push("заглавную букву");
  }

  if (!/\d/.test(value)) {
    missingParts.push("цифру");
  }

  if (!PASSWORD_SPECIAL_CHAR_PATTERN.test(value)) {
    missingParts.push("спецсимвол");
  }

  if (missingParts.length > 0) {
    issues.push(`добавьте ${formatList(missingParts)}`);
  }

  if (issues.length === 0) {
    return null;
  }

  return `Исправьте пароль: ${issues.join("; ")}.`;
};

export const registrationEmailSchema = z
  .string()
  .trim()
  .superRefine((value, ctx) => {
    const message = getEmailValidationMessage(value);

    if (message) {
      addIssue(ctx, message);
    }
  });

const phoneFormSchema = z.string().superRefine((value, ctx) => {
  const message = getPhoneFormValidationMessage(value);

  if (message) {
    addIssue(ctx, message);
  }
});

const phoneRequestSchema = z.string().superRefine((value, ctx) => {
  const message = getPhoneRequestValidationMessage(value);

  if (message) {
    addIssue(ctx, message);
  }
});

const passwordSchema = z.string().superRefine((value, ctx) => {
  const message = getPasswordValidationMessage(value);

  if (message) {
    addIssue(ctx, message);
  }
});

export const registrationFormSchema = z
  .object({
    firstName: createNameSchema("Введите имя", "Имя"),
    lastName: createNameSchema("Введите фамилию", "Фамилия"),
    legalEntity: companyNameSchema,
    phone: phoneFormSchema,
    email: registrationEmailSchema,
    password: passwordSchema,
    confirmPassword: z.string().superRefine((value, ctx) => {
      if (!value) {
        addIssue(ctx, "Повторите пароль");
      }
    }),
    policy: z.boolean().refine((value) => value === true, {
      message:
        "Подтвердите согласие с политикой конфиденциальности и обработкой персональных данных",
    }),
  })
  .superRefine(({ password, confirmPassword }, ctx) => {
    if (confirmPassword && password !== confirmPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["confirmPassword"],
        message: "Пароли не совпадают. Повторите тот же пароль ещё раз",
      });
    }
  });

export const registrationRequestSchema = z.object({
  email: registrationEmailSchema,
  firstName: createNameSchema("Введите имя", "Имя"),
  lastName: createNameSchema("Введите фамилию", "Фамилия"),
  companyName: optionalCompanyNameSchema,
  phoneNumber: phoneRequestSchema,
  password: passwordSchema,
});

export type RegistrationFormValues = z.infer<typeof registrationFormSchema>;
export type RegistrationRequestValues = z.infer<typeof registrationRequestSchema>;
export type RegistrationApiField = keyof RegistrationRequestValues;
export type RegistrationValidationErrors = Partial<
  Record<RegistrationApiField | keyof RegistrationFormValues, string>
>;

export type RegistrationApiResponse = {
  success: boolean;
  message?: string;
  errors?: RegistrationValidationErrors;
};

export const registrationApiToFormFieldMap: Partial<
  Record<RegistrationApiField, keyof RegistrationFormValues>
> = {
  firstName: "firstName",
  lastName: "lastName",
  companyName: "legalEntity",
  phoneNumber: "phone",
  email: "email",
  password: "password",
};

const backendErrorFieldMap: Partial<Record<string, RegistrationApiField>> = {
  email: "email",
  Email: "email",
  userName: "email",
  UserName: "email",
  firstName: "firstName",
  FirstName: "firstName",
  lastName: "lastName",
  LastName: "lastName",
  companyName: "companyName",
  CompanyName: "companyName",
  phone: "phoneNumber",
  Phone: "phoneNumber",
  phoneNumber: "phoneNumber",
  PhoneNumber: "phoneNumber",
  password: "password",
  Password: "password",
};

const getFirstString = (value: unknown) => {
  if (typeof value === "string" && value.trim()) {
    return value.trim();
  }

  if (Array.isArray(value)) {
    const firstString = value.find(
      (item): item is string =>
        typeof item === "string" && item.trim().length > 0,
    );

    return firstString?.trim() ?? null;
  }

  return null;
};

export const flattenRegistrationValidationErrors = (
  error: z.ZodError,
): RegistrationValidationErrors => {
  const { fieldErrors } = error.flatten();

  return Object.entries(fieldErrors).reduce<RegistrationValidationErrors>(
    (accumulator, [fieldName, messages]) => {
      const message = getFirstString(messages);

      if (message) {
        accumulator[fieldName as keyof RegistrationValidationErrors] = message;
      }

      return accumulator;
    },
    {},
  );
};

export const extractRegistrationValidationErrors = (
  payload: unknown,
): RegistrationValidationErrors => {
  if (!payload || typeof payload !== "object") {
    return {};
  }

  const record = payload as Record<string, unknown>;
  const rawErrors =
    record.errors &&
    typeof record.errors === "object" &&
    !Array.isArray(record.errors)
      ? (record.errors as Record<string, unknown>)
      : null;

  if (!rawErrors) {
    return {};
  }

  return Object.entries(rawErrors).reduce<RegistrationValidationErrors>(
    (accumulator, [fieldName, value]) => {
      const mappedField = backendErrorFieldMap[fieldName];
      const message = getFirstString(value);

      if (mappedField && message) {
        accumulator[mappedField] = message;
      }

      return accumulator;
    },
    {},
  );
};

export const getRegistrationErrorMessage = (
  payload: unknown,
  fallback: string,
) => {
  if (payload && typeof payload === "object") {
    const record = payload as Record<string, unknown>;

    for (const key of ["error", "message", "title", "detail"]) {
      const value = record[key];

      if (typeof value === "string" && value.trim()) {
        return value.trim();
      }
    }
  }

  if (typeof payload === "string" && payload.trim()) {
    return payload.trim();
  }

  return fallback;
};
