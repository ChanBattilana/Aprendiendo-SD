import { useState } from 'react';
import { ErrorBox, Page, useLoad } from '../components/ui';
import { getSubscriptions, PLANS, requestPlan } from '../lib/billing';
import type { PlanInterval, Provider } from '../lib/database.types';

const STATUS = { pending: 'pendiente de pago', active: 'activa', past_due: 'con pago atrasado', canceled: 'cancelada' };

export function Plans() {
  const { data, error, reload } = useLoad(getSubscriptions, []);
  const [provider, setProvider] = useState<Provider>('mercadopago');
  const [fail, setFail] = useState<string>();
  const choose = async (p: PlanInterval) => {
    try { await requestPlan(p, provider); setFail(undefined); await reload(); }
    catch (e) { setFail((e as Error).message); }
  };
  return (
    <Page title="Planes" back="/">
      <ErrorBox text={error ?? fail} />
      <p className="mb-3 rounded-xl bg-sky-50 p-3">El cobro todavía no está conectado: elegir un plan guarda el pedido, sin cobrar nada.</p>
      <label className="mb-3 block">Medio de pago
        <select className="input" value={provider} onChange={(e) => setProvider(e.target.value as Provider)}>
          <option value="mercadopago">Mercado Pago</option><option value="stripe">Stripe</option>
        </select>
      </label>
      <ul className="grid gap-3 sm:grid-cols-3">
        {PLANS.map((p) => (
          <li key={p.id} className={`card ${p.best ? 'border-4 !border-emerald-600' : ''}`}>
            {p.best && <p className="font-black text-emerald-700">MEJOR AHORRO</p>}
            <h2 className="text-2xl font-black">{p.name}</h2>
            <p>{p.months} {p.months === 1 ? 'mes' : 'meses'}</p>
            <p className="my-3 font-bold">{p.price}</p>
            <button className="btn-primary w-full" onClick={() => void choose(p.id)}>Elegir</button>
          </li>
        ))}
      </ul>
      <ul className="mt-4">{data?.map((s) => <li key={s.id}>Plan {PLANS.find((p) => p.id === s.plan_interval)?.name}: <strong>{STATUS[s.status]}</strong></li>)}</ul>
    </Page>
  );
}
