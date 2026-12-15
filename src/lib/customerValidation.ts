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

/** States and union territories, offered as suggestions in the State field (which stays free text). */
export const INDIAN_STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh",
  "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep",
  "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry",
  "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand",
  "West Bengal",
] as const;

/** One-line delivery address, e.g. "12 MG Road, Sigra, Varanasi, Uttar Pradesh 221010". */
export function formatAddress(customer: {
  address: string;
  locality?: string;
  city: string;
  state?: string;
  postalCode: string;
}) {
  const parts = [customer.address, customer.locality, customer.city, customer.state]
    .map((part) => part?.trim())
    .filter(Boolean);
  return `${parts.join(", ")} ${customer.postalCode}`.trim();
}

/** What /api/pincode/[pin] returns for a known PIN code. */
export interface PinCodeInfo {
  pin: string;
  city: string;
  state: string;
  /** Post office names in that PIN area, offered as locality suggestions. */
  localities: string[];
}
