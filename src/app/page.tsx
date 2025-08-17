"use client";
import { useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import { formatAmount } from "../lib/currency";

const ONE_TIME_PRICE = 4900;

export default function Page() {
  const [loading, setLoading] = useState(false);
  const handleCheckout = async (
    mode: "payment" | "subscription",
    priceId?: string
  ) => {
    setLoading(true);
    const res = await fetch("/api/checkout/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode, priceId }),
    });
    const data = await res.json();
    if (data.url) {
      window.location.href = data.url;
    } else {
      setLoading(false);
      alert(data.error || "Failed to create session");
    }
  };
  return (
    <div className="grid md:grid-cols-2 gap-8">
      <section className="card">
        <h2 className="text-lg font-semibold mb-2">One‑time • Starter Kit</h2>
        <p className="text-sm text-gray-600 mb-4">
          A simple one-time purchase using Stripe Checkout.
        </p>
        <p className="text-2xl mb-4">
          {formatAmount(
            ONE_TIME_PRICE,
            process.env.NEXT_PUBLIC_DEFAULT_CURRENCY || "USD"
          )}
        </p>
        <button
          className="btn"
          disabled={loading}
          onClick={() => handleCheckout("payment")}
        >
          {loading ? "Redirecting…" : "Buy with Checkout"}
        </button>
      </section>
      <section className="card">
        <h2 className="text-lg font-semibold mb-2">Subscriptions</h2>
        <p className="text-sm text-gray-600 mb-4">
          Choose a plan and pay with Checkout.
        </p>
        <div className="flex gap-3">
          <button
            className="btn"
            onClick={() =>
              handleCheckout(
                "subscription",
                process.env.NEXT_PUBLIC_PRICE_BASIC
              )
            }
          >
            Basic
          </button>
          <button
            className="btn"
            onClick={() =>
              handleCheckout("subscription", process.env.NEXT_PUBLIC_PRICE_PRO)
            }
          >
            Pro
          </button>
          <button
            className="btn"
            onClick={() =>
              handleCheckout(
                "subscription",
                process.env.NEXT_PUBLIC_PRICE_PREMIUM
              )
            }
          >
            Premium
          </button>
        </div>
      </section>
      <section className="card md:col-span-2">
        <h2 className="text-lg font-semibold mb-2">Embedded Payment Element</h2>
        <p className="text-sm text-gray-600 mb-4">
          Use our /checkout page for an in-app payment flow with Apple Pay /
          Google Pay.
        </p>
        <a className="btn" href="/checkout">
          Open embedded checkout
        </a>
      </section>
    </div>
  );
}
