import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { APP_URL, DEFAULT_CURRENCY, TAX_ENABLED } from "@/lib/config";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const { mode, priceId } = await req.json();

  if (mode !== "payment" && mode !== "subscription") {
    return NextResponse.json({ error: "Invalid mode" }, { status: 400 });
  }
  if (mode === "subscription" && !priceId) {
    return NextResponse.json({ error: "Missing priceId" }, { status: 400 });
  }

  try {
    const currency = (
      process.env.DEFAULT_CURRENCY || DEFAULT_CURRENCY
    ).toLowerCase();
    const customerEmail = "customer@example.com"; // TODO: replace with real user if auth enabled

    // Ensure a Stripe Customer + local Customer row
    let customer = await prisma.customer.findUnique({
      where: { email: customerEmail },
    });
    if (!customer) {
      const sc = await stripe.customers.create({ email: customerEmail });
      customer = await prisma.customer.create({
        data: { email: customerEmail, stripeCustomerId: sc.id },
      });
    }

    let session;
    if (mode === "payment") {
      const amount = 4900; // $49
      const order = await prisma.order.create({
        data: {
          customerId: customer.id,
          amount,
          currency: currency.toUpperCase(),
          status: "pending",
        },
      });

      session = await stripe.checkout.sessions.create(
        {
          mode: "payment",
          customer: customer.stripeCustomerId,
          // Or use customer_email: customerEmail,
          line_items: [
            {
              quantity: 1,
              price_data: {
                currency,
                unit_amount: amount,
                product_data: { name: "Starter Kit" },
              },
            },
          ],
          success_url: `${APP_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${APP_URL}/cancel`,
          automatic_tax: { enabled: TAX_ENABLED },
          billing_address_collection: "auto",
          consent_collection: { terms_of_service: undefined },
          payment_intent_data: { metadata: { orderId: order.id } },
          allow_promotion_codes: true,
        },
        { idempotencyKey: `chk_${order.id}` }
      );

      await prisma.order.update({
        where: { id: order.id },
        data: { stripeCheckoutSessionId: session.id },
      });
    } else {
      // mode === "subscription"
      session = await stripe.checkout.sessions.create(
        {
          mode: "subscription",
          customer: customer.stripeCustomerId,
          line_items: [{ price: priceId, quantity: 1 }],
          success_url: `${APP_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${APP_URL}/cancel`,
          automatic_tax: { enabled: TAX_ENABLED },
          billing_address_collection: "auto",
          consent_collection: { terms_of_service: undefined },
          subscription_data: {},
          allow_promotion_codes: true,
        },
        { idempotencyKey: `sub_${customer.id}_${priceId}` }
      );
    }

    return NextResponse.json({ id: session.id, url: session.url });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json(
      { error: e.message || "Failed to create session" },
      { status: 400 }
    );
  }
}
