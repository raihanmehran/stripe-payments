import fs from "fs";
import path from "path";
import Stripe from "stripe";

const key = process.env.STRIPE_SECRET_KEY;
if (!key) {
  console.error("Missing STRIPE_SECRET_KEY");
  process.exit(1);
}
const stripe = new Stripe(key, { apiVersion: "2024-06-20" });

async function ensureProductAndPrices() {
  const business = process.env.BUSINESS_NAME || "[Your Company]";
  // One-time product
  const product = await stripe.products.create({ name: "Starter Kit", default_price_data: { currency: (process.env.DEFAULT_CURRENCY||'USD').toLowerCase(), unit_amount: 4900 } });
  // Plans
  const basic = await stripe.prices.create({
    currency: (process.env.DEFAULT_CURRENCY||'USD').toLowerCase(),
    unit_amount: 900,
    recurring: { interval: "month" },
    product_data: { name: `${business} Basic` },
  });
  const pro = await stripe.prices.create({
    currency: (process.env.DEFAULT_CURRENCY||'USD').toLowerCase(),
    unit_amount: 2900,
    recurring: { interval: "month" },
    product_data: { name: `${business} Pro` },
  });
  const premium = await stripe.prices.create({
    currency: (process.env.DEFAULT_CURRENCY||'USD').toLowerCase(),
    unit_amount: 9900,
    recurring: { interval: "month" },
    product_data: { name: `${business} Premium` },
  });

  const envPath = path.join(process.cwd(), ".env.local");
  const envContent = [
    `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=${process.env.STRIPE_PUBLISHABLE_KEY || ""}`,
    `STRIPE_SECRET_KEY=${key}`,
    `STRIPE_WEBHOOK_SECRET=${process.env.STRIPE_WEBHOOK_SECRET || ""}`,
    `NEXT_PUBLIC_PRICE_BASIC=${basic.id}`,
    `NEXT_PUBLIC_PRICE_PRO=${pro.id}`,
    `NEXT_PUBLIC_PRICE_PREMIUM=${premium.id}`,
  ].join("\n");
  fs.writeFileSync(envPath, envContent);
  console.log("Wrote .env.local with new price IDs:", basic.id, pro.id, premium.id);
}

ensureProductAndPrices().catch(e => { console.error(e); process.exit(1); });
