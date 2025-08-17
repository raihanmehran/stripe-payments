import Stripe from "stripe";
import { createHmac } from "crypto";

test("can generate test header string for webhook", () => {
  const payload = JSON.stringify({ id: "evt_test", object: "event", type: "payment_intent.succeeded" });
  const secret = "whsec_test";
  const timestamp = Math.floor(Date.now()/1000);
  const signature = createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest("hex");
  const header = `t=${timestamp},v1=${signature}`;
  expect(header).toContain("t=");
});
