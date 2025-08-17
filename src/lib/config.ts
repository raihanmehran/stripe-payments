export const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
export const DEFAULT_CURRENCY = process.env.DEFAULT_CURRENCY || "USD";
export const ALLOWED_COUNTRIES = (
  process.env.ALLOWED_COUNTRIES || "US,GB,DE,DK,SE"
)
  .split(",")
  .map((s) => s.trim());
export const BUSINESS_NAME = process.env.BUSINESS_NAME || "[Your Company]";
export const TAX_ENABLED =
  (process.env.TAX_ENABLED || "no").toLowerCase() === "yes";
