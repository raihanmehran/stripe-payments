'use client';
import { useEffect, useState } from 'react';
import { Elements, PaymentElement, useElements, useStripe, AddressElement, PaymentRequestButtonElement } from '@stripe/react-stripe-js';
import { loadStripe, Stripe, StripePaymentRequestButtonElementOptions } from '@stripe/stripe-js';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

const schema = z.object({
  amount: z.number().int().min(50),
  currency: z.string().min(3),
});

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '');

function CheckoutForm() {
  const stripe = useStripe();
  const elements = useElements();
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [paymentRequest, setPaymentRequest] = useState<ReturnType<Stripe["paymentRequest"]> | null>(null);

  useEffect(() => {
    if (!stripe) return;
    const pr = stripe.paymentRequest({
      country: 'US',
      currency: process.env.NEXT_PUBLIC_DEFAULT_CURRENCY || 'usd',
      total: { label: 'Starter Kit', amount: 4900 },
      requestPayerName: true,
      requestPayerEmail: true,
    });
    pr.canMakePayment().then(result => {
      if (result) setPaymentRequest(pr);
    });
  }, [stripe]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setLoading(true);
    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/success`,
      }
    });
    if (error) setMessage(error.message || 'Payment failed');
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {paymentRequest && (
        <div className="p-3 border rounded-xl">
          <PaymentRequestButtonElement options={{ paymentRequest } as StripePaymentRequestButtonElementOptions} />
        </div>
      )}
      <AddressElement options={{ mode: 'shipping' }} />
      <PaymentElement />
      <button disabled={loading || !stripe || !elements} className="btn" type="submit">
        {loading ? 'Processing…' : 'Pay'}
      </button>
      {message && <div className="text-red-600 text-sm">{message}</div>}
    </form>
  );
}

export default function Page() {
  const [clientSecret, setClientSecret] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/payment-intents', { method: 'POST' })
      .then(res => res.json())
      .then(d => setClientSecret(d.clientSecret));
  }, []);

  if (!clientSecret) return <div>Preparing checkout…</div>;
  return (
    <Elements options={{ clientSecret, appearance: { theme: 'stripe' } }} stripe={stripePromise}>
      <div className="card max-w-xl mx-auto">
        <h1 className="text-xl font-semibold mb-4">Pay with Payment Element</h1>
        <CheckoutForm />
      </div>
    </Elements>
  );
}
