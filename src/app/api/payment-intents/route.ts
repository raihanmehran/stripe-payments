import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { DEFAULT_CURRENCY } from "@/lib/config";

export async function POST(req: NextRequest) {
  try {
    const currency = (
      process.env.DEFAULT_CURRENCY || DEFAULT_CURRENCY
    ).toLowerCase();
    const amount = 4900;
    const email = "customer@example.com";

    let customer = await prisma.customer.findUnique({ where: { email } });
    if (!customer) {
      const sc = await stripe.customers.create({ email });
      customer = await prisma.customer.create({
        data: { email, stripeCustomerId: sc.id },
      });
    }

    const order = await prisma.order.create({
      data: {
        customerId: customer.id,
        amount,
        currency: currency.toUpperCase(),
        status: "pending",
      },
    });

    const pi = await stripe.paymentIntents.create(
      {
        amount,
        currency,
        customer: customer.stripeCustomerId,
        automatic_payment_methods: { enabled: true },
        metadata: { orderId: order.id },
      },
      { idempotencyKey: `pi_${order.id}` }
    );

    await prisma.order.update({
      where: { id: order.id },
      data: { stripePaymentIntentId: pi.id },
    });
    return NextResponse.json({ clientSecret: pi.client_secret });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
