import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";

export async function processStripeEvent(type: string, data: any) {
  switch (type) {
    case "checkout.session.completed": {
      const session = data.object;
      // If subscription, create Subscription row
      if (session.mode === "subscription" && session.subscription) {
        const sub = await stripe.subscriptions.retrieve(
          session.subscription as string
        );
        const customer = await prisma.customer.findFirst({
          where: { stripeCustomerId: session.customer as string },
        });
        if (customer) {
          await prisma.subscription.upsert({
            where: { stripeSubscriptionId: sub.id },
            update: {
              status: sub.status,
              priceId: sub.items.data[0]?.price?.id || "unknown",
              currentPeriodEnd: sub.current_period_end
                ? new Date(sub.current_period_end * 1000)
                : null,
            },
            create: {
              customerId: customer.id,
              stripeSubscriptionId: sub.id,
              priceId: sub.items.data[0]?.price?.id || "unknown",
              status: sub.status,
              currentPeriodEnd: sub.current_period_end
                ? new Date(sub.current_period_end * 1000)
                : null,
            },
          });
        }
      }
      break;
    }
    case "payment_intent.succeeded": {
      const pi = data.object;
      const orderId = pi.metadata?.orderId;
      if (orderId) {
        await prisma.order.update({
          where: { id: orderId },
          data: { status: "succeeded" },
        });
      }
      break;
    }
    case "payment_intent.payment_failed": {
      const pi = data.object;
      const orderId = pi.metadata?.orderId;
      if (orderId) {
        await prisma.order.update({
          where: { id: orderId },
          data: { status: "failed" },
        });
      }
      break;
    }
    case "invoice.paid": {
      const invoice = data.object;
      const pdf = invoice.invoice_pdf;
      if (invoice.subscription && pdf) {
        await prisma.subscription.update({
          where: { stripeSubscriptionId: invoice.subscription as string },
          data: { invoicePdfUrl: pdf },
        });
      }
      break;
    }
    case "invoice.payment_failed": {
      // Optionally flag the subscription
      break;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const sub = data.object;
      await prisma.subscription.upsert({
        where: { stripeSubscriptionId: sub.id },
        update: {
          status: sub.status,
          currentPeriodEnd: sub.current_period_end
            ? new Date(sub.current_period_end * 1000)
            : null,
          priceId: sub.items.data[0]?.price?.id || "unknown",
        },
        create: {
          customerId: (await prisma.customer.findFirst({
            where: { stripeCustomerId: sub.customer as string },
          }))!.id,
          stripeSubscriptionId: sub.id,
          status: sub.status,
          currentPeriodEnd: sub.current_period_end
            ? new Date(sub.current_period_end * 1000)
            : null,
          priceId: sub.items.data[0]?.price?.id || "unknown",
        },
      });
      break;
    }
    case "charge.dispute.created": {
      // Log and flag order
      break;
    }
    default:
      break;
  }
}
