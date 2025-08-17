import jwt from "jsonwebtoken";
import { cookies } from "next/headers";

const COOKIE_NAME = "admin_session";
const CSRF_COOKIE = "csrf_token";

export function requireAdminCookie() {
  const c = cookies().get(COOKIE_NAME)?.value;
  if (!c) return null;
  try {
    const data = jwt.verify(c, process.env.ADMIN_PASSWORD || "dev-secret");
    return data as any;
  } catch {
    return null;
  }
}

export function setAdminCookie() {
  const token = jwt.sign({ admin: true, iat: Math.floor(Date.now()/1000) }, process.env.ADMIN_PASSWORD || "dev-secret", { expiresIn: "12h" });
  const csrf = cryptoRandomId();
  return { token, csrf };
}

export function verifyCsrf(headerToken?: string) {
  const cookie = cookies().get(CSRF_COOKIE)?.value;
  if (!cookie || !headerToken) return false;
  return cookie === headerToken;
}

function cryptoRandomId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16))).map(b => b.toString(16).padStart(2, "0")).join("");
}

export { COOKIE_NAME, CSRF_COOKIE };
