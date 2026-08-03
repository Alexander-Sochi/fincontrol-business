import { describe, expect, it } from "vitest";

import {
  getEmailValidationMessage,
  isAllowedRussianRegistrationEmail,
  registrationEmailSchema,
  registrationFormSchema,
  RUSSIAN_EMAIL_REQUIREMENT_MESSAGE,
} from "@/lib/registrationValidation";

const validRegistrationValues = {
  firstName: "Иван",
  lastName: "Иванов",
  legalEntity: "ООО ФинКонтроль",
  phone: "(999) 123-45-67",
  email: "ivan@company.ru",
  password: "Aa123!",
  confirmPassword: "Aa123!",
  policy: true,
};

describe("registration email validation", () => {
  it("allows corporate email addresses in the .ru zone", () => {
    const email = "n.vishkina@blstcs.ru";

    expect(isAllowedRussianRegistrationEmail(email)).toBe(true);
    expect(getEmailValidationMessage(email)).toBeNull();
    expect(registrationEmailSchema.safeParse(email).success).toBe(true);
  });

  it("allows subdomains in the .ru zone", () => {
    expect(isAllowedRussianRegistrationEmail("name@team.company.ru")).toBe(
      true,
    );
  });

  it("rejects domains outside the .ru zone", () => {
    expect(isAllowedRussianRegistrationEmail("name@example.com")).toBe(false);
    expect(getEmailValidationMessage("name@example.com")).toBe(
      RUSSIAN_EMAIL_REQUIREMENT_MESSAGE,
    );
  });

  it("rejects domains that only contain .ru before another suffix", () => {
    expect(isAllowedRussianRegistrationEmail("name@company.ru.com")).toBe(
      false,
    );
  });
});

describe("registration phone validation", () => {
  it("allows a 10-digit phone number without the +7 code", () => {
    expect(registrationFormSchema.safeParse(validRegistrationValues).success).toBe(
      true,
    );
  });

  it("explains that +7 should not be typed into the phone field", () => {
    const result = registrationFormSchema.safeParse({
      ...validRegistrationValues,
      phone: "+7 (999) 123-45-67",
    });

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.error.flatten().fieldErrors.phone?.[0]).toContain(
        "Не вводите +7",
      );
    }
  });
});
