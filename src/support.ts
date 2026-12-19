// Support payments via Stripe Checkout. Ported from ModderBot's checkout (src/modderbot-src/functions/api/checkout.ts
// + lib/checkout-session.ts): the secret key lives only in the Worker secret STRIPE_SECRET_KEY, the request is built
// by a pure function, and the browser only ever gets Stripe's hosted checkout URL.
// Differences from ModderBot: no price ids to create (amounts are fixed here with price_data), no automatic tax or
// Stripe-side Terms box (the site's own required tick box covers the Terms), and live keys are allowed.

export const SUPPORT_OPTIONS = {
  once5: { cents: 500, mode: "payment", label: "$5 once" },
  once10: { cents: 1000, mode: "payment", label: "$10 once" },
  once25: { cents: 2500, mode: "payment", label: "$25 once" },
  once50: { cents: 5000, mode: "payment", label: "$50 once" },
  month3: { cents: 300, mode: "subscription", label: "$3 a month" },
  month5: { cents: 500, mode: "subscription", label: "$5 a month" },
  month10: { cents: 1000, mode: "subscription", label: "$10 a month" },
} as const;
export type SupportOption = keyof typeof SUPPORT_OPTIONS;
export const isSupportOption = (v: unknown): v is SupportOption => typeof v === "string" && Object.prototype.hasOwnProperty.call(SUPPORT_OPTIONS, v);

export function buildSupportForm(opt: SupportOption, origin: string): URLSearchParams {
  const o = SUPPORT_OPTIONS[opt];
  const form = new URLSearchParams({
    mode: o.mode,
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "usd",
    "line_items[0][price_data][unit_amount]": String(o.cents),
    "line_items[0][price_data][product_data][name]": "Support Ed's Ethical Data Source",
    "line_items[0][price_data][product_data][description]": "A support payment to Global Panopticon LLC. Not a charitable donation and not tax-deductible.",
    success_url: `${origin}/support?thanks=1`,
    cancel_url: `${origin}/support?canceled=1`,
    "metadata[product]": `support_${opt}`,
    "custom_text[submit][message]": "Support payments are not tax-deductible and are non-refundable except as our Terms say.",
  });
  if (o.mode === "subscription") {
    form.set("line_items[0][price_data][recurring][interval]", "month");
    form.set("subscription_data[metadata][product]", `support_${opt}`);
  } else {
    form.set("payment_intent_data[metadata][product]", `support_${opt}`);
  }
  return form;
}

export async function createSupportCheckout(key: string | undefined, opt: SupportOption, origin: string): Promise<string | null> {
  if (!key || !/^(sk|rk)_(test|live)_/.test(key)) return null; // rk_ = restricted key (recommended: Checkout Sessions write only)
  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/x-www-form-urlencoded" },
    body: buildSupportForm(opt, origin),
  });
  const data = (await res.json().catch(() => ({}))) as { url?: string };
  return res.ok && data.url ? data.url : null;
}
