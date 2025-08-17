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

  const orderId = form.get("orderId")?.toString();
  if (!orderId)
    return NextResponse.json({ error: "Missing orderId" }, { status: 400 });

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order?.stripePaymentIntentId)
    return NextResponse.json(
      { error: "Order not refundable" },
      { status: 400 }
    );

  const payment = await stripe.paymentIntents.retrieve(
    order.stripePaymentIntentId
  );
  const chargeId = payment.latest_charge as string | null;
  if (!chargeId)
    return NextResponse.json({ error: "No charge" }, { status: 400 });

  await stripe.refunds.create(
    { charge: chargeId },
    { idempotencyKey: `refund_${order.id}` }
  );
  await prisma.order.update({
    where: { id: orderId },
    data: { status: "refunded" },
  });
  return NextResponse.redirect(new URL("/admin", req.url));
}
