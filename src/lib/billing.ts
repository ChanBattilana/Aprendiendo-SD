import type { PlanInterval, Provider, Subscription } from './database.types';
import { errorText, supabase } from './supabase';

const env = import.meta.env;
export const PLANS: { id: PlanInterval; name: string; months: number; price: string; best?: boolean }[] = [
  { id: 'monthly', name: 'MENSUAL', months: 1, price: env.VITE_PRICE_MONTHLY || 'PRECIO A DEFINIR' },
  { id: 'quarterly', name: 'TRIMESTRAL', months: 3, price: env.VITE_PRICE_QUARTERLY || 'PRECIO A DEFINIR' },
  { id: 'annual', name: 'ANUAL', months: 12, price: env.VITE_PRICE_ANNUAL || 'PRECIO A DEFINIR', best: true },
];

export async function getSubscriptions(): Promise<Subscription[]> {
  const { data, error } = await supabase.from('subscriptions').select('*').order('created_at', { ascending: false });
  if (error) throw new Error(errorText(error));
  return data;
}

/** Deja el pedido 'pending' en la base. El cobro y la activación los hace el webhook (supabase/functions). */
export async function requestPlan(interval: PlanInterval, provider: Provider): Promise<void> {
  const { error } = await supabase.rpc('request_subscription', { p_interval: interval, p_provider: provider });
  if (error) throw new Error(errorText(error));
}

export const BILLING_ENFORCED = env.VITE_BILLING_ENFORCED === 'true';

export function hasActiveSubscription(subs: Subscription[]): boolean {
  const now = Date.now();
  return subs.some(
    (s) => s.status === 'active' && (!s.current_period_end || new Date(s.current_period_end).getTime() > now),
  );
}
