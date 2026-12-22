// Supabase Edge Function: Webhook de Mercado Pago (Suscripciones / Preapproval).
// Variables de entorno requeridas en Supabase Secrets:
// - MP_WEBHOOK_SECRET
// - MP_ACCESS_TOKEN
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

function parseSignatureHeader(header: string | null): { ts?: string; v1?: string } {
  if (!header) return {};
  const out: { ts?: string; v1?: string } = {};
  for (const part of header.split(',')) {
    const [k, v] = part.split('=').map((s) => s.trim());
    if (k === 'ts') out.ts = v;
    if (k === 'v1') out.v1 = v;
  }
  return out;
}

function mapMpStatus(mpStatus: string): 'pending' | 'active' | 'past_due' | 'canceled' {
  switch (mpStatus) {
    case 'authorized':
      return 'active';
    case 'paused':
      return 'past_due';
    case 'cancelled':
      return 'canceled';
    default:
      return 'pending';
  }
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405 });

  const secret = Deno.env.get('MP_WEBHOOK_SECRET');
  const accessToken = Deno.env.get('MP_ACCESS_TOKEN');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!secret || !accessToken || !supabaseUrl || !serviceKey) {
    return new Response('Missing server configuration', { status: 500 });
  }

  const body = await req.json().catch(() => null) as { data?: { id?: string }; type?: string } | null;
  const dataId = body?.data?.id ?? new URL(req.url).searchParams.get('data.id');
  if (!dataId) return new Response('Missing data.id', { status: 400 });

  const { ts, v1 } = parseSignatureHeader(req.headers.get('x-signature'));
  const requestId = req.headers.get('x-request-id') ?? '';
  if (!ts || !v1) return new Response('Missing signature', { status: 401 });

  const manifest = `id:${dataId};request-id:${requestId};ts:${ts};`;
  const expected = await hmacSha256Hex(secret, manifest);
  if (!timingSafeEqual(expected, v1)) {
    return new Response('Invalid signature', { status: 401 });
  }

  // Consultar el estado real en Mercado Pago (no confiar en el payload del webhook).
  const mpRes = await fetch(`https://api.mercadopago.com/preapproval/${encodeURIComponent(dataId)}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!mpRes.ok) {
    return new Response('Failed to fetch Mercado Pago preapproval', { status: 502 });
  }

  const mpData = await mpRes.json() as {
    id: string;
    status: string;
    external_reference?: string;
    next_payment_date?: string;
  };

  const patch = {
    provider: 'mercadopago',
    external_subscription_id: mpData.id,
    status: mapMpStatus(mpData.status),
    current_period_end: mpData.next_payment_date ?? null,
  };

  const filter = mpData.external_reference
    ? `id=eq.${encodeURIComponent(mpData.external_reference)}`
    : `external_subscription_id=eq.${encodeURIComponent(mpData.id)}`;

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

  if (!dbRes.ok) {
    return new Response('Database update failed', { status: 500 });
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
});
