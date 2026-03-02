import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * @description Shadcn generated function to merge tailwind classes
 * @param inputs array of tailwind classes
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 *
 * @description Transform phone number to 7XXXXXXXXXX
 * @param phone string
 * @returns string
 */
export function transformPhoneNumber(phone: string): string {
  let cleanedPhone = phone.replace(/\D/g, "");

  if (!cleanedPhone.startsWith("7")) {
    cleanedPhone = "7" + cleanedPhone;
  }

  return cleanedPhone;
}

/**
 *
 * @description Transform string to phone number (XXX)-XXX-XX-XX
 * @param phone string
 * @returns string
 */
export function transformNumberToPhone(num: number): string {
  let phone = num.toString().slice(1);
  if (phone.length === 10) {
    phone = `(${phone.slice(0, 3)}) ${phone.slice(3, 6)}-${phone[6] + phone[7]}-${phone[8] + phone[9]}`;
  }
  return phone;
}

/**
 *
 * @description Format number to currency format 0 000,00 ₽
 * @param value number
 * @returns string
 */
// export function formatCurrency(value: number) {
//   return new Intl.NumberFormat("ru-RU", {
//     style: "currency",
//     currency: "RUB",
//     minimumFractionDigits: 2,
//   }).format(value);
// }
export const formatCurrency = (num?: number | null) => {
  if (num == null || Number.isNaN(num)) return ""; // ✅ теперь 0 не считается пустым
  return num.toLocaleString("ru-RU", { style: "currency", currency: "RUB" });
};

/**
 *
 * @description Censoring the account number *********1234
 * @param value string
 * @returns string
 */
export function censoredAccountNumber(accountNumber: string) {
  const countUncensored = 4
  if (!accountNumber || accountNumber.length <= countUncensored) return accountNumber;

  const censoredSymb = "*"
  const censuredString = censoredSymb.repeat(accountNumber.length - countUncensored)
  const uncensoredNumbers = accountNumber.slice(-countUncensored)
  return `${censuredString}${uncensoredNumbers}`
}
