import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { processStripeEvent } from "./processor";

export const runtime = "nodejs"; // need raw body

export async function POST(req: NextRequest) {
  const sig = req.headers.get("stripe-signature");
  if (!sig)
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });

  const buf = Buffer.from(await req.arrayBuffer());
  let event;
  try {
    const secret = process.env.STRIPE_WEBHOOK_SECRET!;
    event = stripe.webhooks.constructEvent(buf, sig, secret);
  } catch (err: any) {
    console.error("Webhook signature verification failed.", err.message);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  // De-dupe
  const existing = await prisma.webhookEvent.findUnique({
    where: { stripeEventId: event.id },
  });
  if (existing && existing.processedAt) {
    return NextResponse.json({ ok: true, deduped: true });
  }

  // Persist event
  const saved = await prisma.webhookEvent.upsert({
    where: { stripeEventId: event.id },
    update: {
      type: event.type,
      payload: JSON.parse(JSON.stringify(event)),
      updatedAt: new Date(),
    },
    create: {
      stripeEventId: event.id,
      type: event.type,
      payload: JSON.parse(JSON.stringify(event)),
    },
  });

  try {
    await processStripeEvent(event.type, event);
    await prisma.webhookEvent.update({
      where: { id: saved.id },
      data: { processedAt: new Date() },
    });
  } catch (e) {
    console.error("Webhook processing error", e);
    // Let Stripe retry
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }
  return NextResponse.json({ received: true });
}
