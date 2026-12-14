/**
 * Checks for the checkout address form, shared by the browser (as the customer
 * types) and the order API (which must not trust the browser).
 */

/** Indian mobile number: exactly 10 digits. */
export const PHONE_PATTERN = /^\d{10}$/;
/** Indian PIN code: exactly 6 digits, never starting with 0. */
export const POSTAL_CODE_PATTERN = /^[1-9]\d{5}$/;

export const PHONE_ERROR = "Enter a 10-digit mobile number (numbers only).";
export const POSTAL_CODE_ERROR = "Enter a 6-digit PIN code (numbers only).";

/**
 * Keeps only digits, up to 10. A pasted "+91 98765 43210" or "098765 43210"
 * loses its country code / leading 0 and becomes "9876543210".
 */
export function cleanPhoneInput(value: string) {
  let digits = value.replace(/\D/g, "");
  if (digits.length > 10 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.length > 10 && digits.startsWith("0")) digits = digits.slice(1);
  return digits.slice(0, 10);
}

/** Keeps only digits, up to 6. */
export function cleanPostalCodeInput(value: string) {
  return value.replace(/\D/g, "").slice(0, 6);
}
