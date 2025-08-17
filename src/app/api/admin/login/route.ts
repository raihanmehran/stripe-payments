import { NextRequest, NextResponse } from "next/server";
import { setAdminCookie, COOKIE_NAME, CSRF_COOKIE } from "@/lib/admin-auth";

export async function POST(req: NextRequest) {
  const { email, password } = await req.json();
  if (
    email === process.env.ADMIN_EMAIL &&
    password === process.env.ADMIN_PASSWORD
  ) {
    const { token, csrf } = setAdminCookie();
    const res = NextResponse.json({ ok: true });
    res.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 12,
      path: "/",
    });
    res.cookies.set(CSRF_COOKIE, csrf, {
      httpOnly: false,
      secure: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 12,
      path: "/",
    });
    return res;
  }
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
