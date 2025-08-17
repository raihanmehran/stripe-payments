import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { requireAdminCookie } from "@/lib/admin-auth";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

export default async function Page() {
  const admin = requireAdminCookie();
  if (!admin) {
    return (
      <div className="card">
        <p>Not authenticated. <Link className="text-blue-600" href="/admin/login">Log in</Link></p>
      </div>
    );
  }

  const [orders, subs, events] = await Promise.all([
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 20, include: { customer: true } }),
    prisma.subscription.findMany({ orderBy: { createdAt: "desc" }, take: 20, include: { customer: true } }),
    prisma.webhookEvent.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
  ]);

  const csrf = cookies().get("csrf_token")?.value;

  return (
    <div className="space-y-8">
      <section className="card">
        <h2 className="text-lg font-semibold mb-3">Orders</h2>
        <table className="table">
          <thead><tr><th>When</th><th>Status</th><th>Amount</th><th>Currency</th><th>Customer</th><th>Actions</th></tr></thead>
          <tbody>
            {orders.map(o => (
              <tr key={o.id}>
                <td>{new Date(o.createdAt).toLocaleString()}</td>
                <td>{o.status}</td>
                <td>{(o.amount/100).toFixed(2)}</td>
                <td>{o.currency}</td>
                <td>{o.customer?.email}</td>
                <td className="flex gap-2">
                  {o.status === 'succeeded' && (
                    <form action="/api/admin/refund" method="POST">
                      <input type="hidden" name="orderId" value={o.id} />
                      <input type="hidden" name="csrf" value={csrf} />
                      <button className="btn">Refund</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card">
        <h2 className="text-lg font-semibold mb-3">Subscriptions</h2>
        <table className="table">
          <thead><tr><th>When</th><th>Status</th><th>Plan</th><th>Period End</th><th>Customer</th><th>Actions</th></tr></thead>
          <tbody>
            {subs.map(s => (
              <tr key={s.id}>
                <td>{new Date(s.createdAt).toLocaleString()}</td>
                <td>{s.status}</td>
                <td>{s.priceId}</td>
                <td>{s.currentPeriodEnd ? new Date(s.currentPeriodEnd).toLocaleDateString() : '-'}</td>
                <td>{s.customer?.email}</td>
                <td className="flex gap-2">
                  <form action="/api/admin/cancel-subscription" method="POST">
                    <input type="hidden" name="subscriptionId" value={s.id} />
                    <input type="hidden" name="csrf" value={csrf} />
                    <button className="btn">Cancel</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card">
        <h2 className="text-lg font-semibold mb-3">Events</h2>
        <table className="table">
          <thead><tr><th>When</th><th>Type</th><th>Processed</th><th>Actions</th></tr></thead>
          <tbody>
            {events.map(e => (
              <tr key={e.id}>
                <td>{new Date(e.createdAt).toLocaleString()}</td>
                <td>{e.type}</td>
                <td>{e.processedAt ? 'yes' : 'no'}</td>
                <td>
                  <form action="/api/admin/replay-event" method="POST">
                    <input type="hidden" name="eventId" value={e.id} />
                    <input type="hidden" name="csrf" value={csrf} />
                    <button className="btn">Reprocess</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
