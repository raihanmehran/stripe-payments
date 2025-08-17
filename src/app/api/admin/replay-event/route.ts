import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminCookie, verifyCsrf } from "@/lib/admin-auth";
import { processStripeEvent } from "@/app/api/webhooks/stripe/processor";

export async function POST(req: NextRequest) {
  const admin = requireAdminCookie();
  if (!admin)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const form = await req.formData();
  const csrf = form.get("csrf")?.toString();
  if (!verifyCsrf(csrf || undefined))
    return NextResponse.json({ error: "Bad CSRF" }, { status: 400 });

  const eventId = form.get("eventId")?.toString();
  if (!eventId)
    return NextResponse.json({ error: "Missing eventId" }, { status: 400 });

  const evt = await prisma.webhookEvent.findUnique({ where: { id: eventId } });
  if (!evt) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await processStripeEvent(evt.type, evt.payload as any);
  await prisma.webhookEvent.update({
    where: { id: eventId },
    data: { processedAt: new Date(), replayCount: evt.replayCount + 1 },
  });
  return NextResponse.redirect(new URL("/admin", req.url));
}
