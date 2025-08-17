import { NextRequest, NextResponse } from "next/server";
import { APP_URL } from "@/lib/config";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe"; // <-- use your configured instance

export async function POST(req: NextRequest) {
  try {
    const email = "customer@example.com";
    const customer = await prisma.customer.findUnique({ where: { email } });
    if (!customer)
      return NextResponse.json({ error: "No customer" }, { status: 404 });

    const session = await stripe.billingPortal.sessions.create({
      customer: customer.stripeCustomerId,
      return_url: `${APP_URL}/account`,
    });

    return NextResponse.json({ url: session.url });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
