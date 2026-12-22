// Supabase Edge Function: Webhook de Stripe.
// Variables de entorno requeridas en Supabase Secrets:
// - STRIPE_WEBHOOK_SECRET
// - SUPABASE_URL
// - SUPABASE_SERVICE_ROLE_KEY

declare const Deno: {
  env: { get(key: string): string | undefined };
  serve(handler: (req: Request) => Promise<Response> | Response): void;
};

const enc = new TextEncoder();

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function parseStripeSignature(header: string | null): { t?: string; v1: string[] } {
  if (!header) return { v1: [] };
  let t: string | undefined;
  const v1: string[] = [];
  for (const part of header.split(',')) {
    const [k, v] = part.split('=').map((s) => s.trim());
    if (k === 't') t = v;
    if (k === 'v1' && v) v1.push(v);
  }
  return { t, v1 };
}

function mapStripeStatus(status: string): 'pending' | 'active' | 'past_due' | 'canceled' {
  switch (status) {
    case 'active':
    case 'trialing':
      return 'active';
    case 'past_due':
    case 'unpaid':
      return 'past_due';
    case 'canceled':
    case 'incomplete_expired':
      return 'canceled';
    default:
      return 'pending';
  }
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405 });

  const secret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!secret || !supabaseUrl || !serviceKey) {
    return new Response('Missing server configuration', { status: 500 });
  }

  const rawBody = await req.text();
  const { t, v1 } = parseStripeSignature(req.headers.get('stripe-signature'));
  if (!t || v1.length === 0) return new Response('Missing signature', { status: 401 });

  const ageSeconds = Math.abs(Math.floor(Date.now() / 1000) - Number(t));
  if (!Number.isFinite(ageSeconds) || ageSeconds > 300) {
    return new Response('Timestamp outside tolerance', { status: 401 });
  }

  const expected = await hmacSha256Hex(secret, `${t}.${rawBody}`);
  if (!v1.some((sig) => timingSafeEqual(expected, sig))) {
    return new Response('Invalid signature', { status: 401 });
  }

  const event = JSON.parse(rawBody) as {
    type: string;
    data: {
      object: {
        id: string;
        client_reference_id?: string | null;
        subscription?: string | null;
        status?: string;
        current_period_end?: number;
      };
    };
  };

  const obj = event.data.object;
  let filter: string | null = null;
  let patch: Record<string, unknown> | null = null;

  if (event.type === 'checkout.session.completed' && obj.client_reference_id) {
    filter = `id=eq.${encodeURIComponent(obj.client_reference_id)}`;
    patch = {
      provider: 'stripe',
      external_subscription_id: obj.subscription ?? obj.id,
      status: 'active',
    };
  } else if (
    event.type === 'customer.subscription.updated' ||
    event.type === 'customer.subscription.deleted'
  ) {
    filter = `external_subscription_id=eq.${encodeURIComponent(obj.id)}`;
    patch = {
      status: event.type === 'customer.subscription.deleted' ? 'canceled' : mapStripeStatus(obj.status ?? 'pending'),
      current_period_end: obj.current_period_end
        ? new Date(obj.current_period_end * 1000).toISOString()
        : null,
    };
  }

  if (filter && patch) {
    const dbRes = await fetch(`${supabaseUrl}/rest/v1/subscriptions?${filter}`, {
      method: 'PATCH',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(patch),
    });
    if (!dbRes.ok) return new Response('Database update failed', { status: 500 });
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
});
