import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { requireAdminCookie, verifyCsrf } from "@/lib/admin-auth";

export async function POST(req: NextRequest) {
  const admin = requireAdminCookie();
  if (!admin)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const form = await req.formData();
  const csrf = form.get("csrf")?.toString();
  if (!verifyCsrf(csrf || undefined))
    return NextResponse.json({ error: "Bad CSRF" }, { status: 400 });

  const id = form.get("subscriptionId")?.toString();
  if (!id)
    return NextResponse.json(
      { error: "Missing subscriptionId" },
      { status: 400 }
    );

  const sub = await prisma.subscription.findUnique({ where: { id } });
  if (!sub) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await stripe.subscriptions.update(sub.stripeSubscriptionId, {
    cancel_at_period_end: true,
  });
  await prisma.subscription.update({
    where: { id },
    data: { status: "canceled" },
  });
  return NextResponse.redirect(new URL("/admin", req.url));
}
