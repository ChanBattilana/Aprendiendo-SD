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
      <ul className="grid gap-4 sm:grid-cols-3">
        {PLANS.map((p) => (
          <li key={p.id} className={`card flex flex-col justify-between transition hover:shadow-md ${p.best ? 'border-2 !border-emerald-500 ring-4 ring-emerald-50' : ''}`}>
            <div>
              {p.best && <span className="mb-2 inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-800">MEJOR AHORRO</span>}
              <h2 className="text-2xl font-black text-slate-900">{p.name}</h2>
              <p className="text-sm font-semibold text-slate-500">{p.months} {p.months === 1 ? 'mes' : 'meses'}</p>
              <p className="my-4 text-2xl font-black text-indigo-700">{p.price}</p>
            </div>
            <button className="btn-primary w-full" onClick={() => void choose(p.id)}>Elegir</button>
          </li>
        ))}
      </ul>
      <ul className="mt-4">{data?.map((s) => <li key={s.id}>Plan {PLANS.find((p) => p.id === s.plan_interval)?.name}: <strong>{STATUS[s.status]}</strong></li>)}</ul>
    </Page>
  );
}
