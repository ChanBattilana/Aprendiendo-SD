import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Avatar, ErrorBox, Page, Spinner, useLoad } from '../components/ui';
import { useAuth } from '../lib/auth';
import { listStudents } from '../lib/data';
import { errorText, supabase } from '../lib/supabase';
import { StudentForm } from './StudentForm';

export function Dashboard() {
  const { profile } = useAuth();
  const therapist = profile?.role === 'therapist';
  const { data, error, reload } = useLoad(listStudents, []);
  const [adding, setAdding] = useState(false);
  const [code, setCode] = useState('');
  const [fail, setFail] = useState<string>();

  const redeem = async (e: FormEvent) => {
    e.preventDefault();
    const { error: err } = await supabase.rpc('redeem_invite_code', { p_code: code });
    setFail(err ? errorText(err) : undefined);
    if (!err) { setCode(''); await reload(); }
  };

  return (
    <Page title={therapist ? 'Mis alumnos' : 'Mi familia'}>
      <ErrorBox text={error ?? fail} />
      {therapist && (
        <form onSubmit={(e) => void redeem(e)} className="card mb-4 flex flex-wrap gap-2">
          <label className="grow">Código que te dio la familia<input className="input uppercase" required value={code} onChange={(e) => setCode(e.target.value)} /></label>
          <button className="btn-primary self-end">Vincular alumno</button>
        </form>
      )}
      {!data && !error && <Spinner />}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data?.map((s) => (
          <li key={s.id} className="card flex flex-col justify-between transition hover:shadow-md">
            <div className="mb-4 flex items-center gap-4">
              <Avatar name={s.display_name} band={s.age_band} style={s.avatar_style} />
              <div>
                <p className="text-xl font-black text-slate-900">{s.display_name}</p>
                <div className="mt-1 flex flex-wrap gap-1.5 text-xs font-bold">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-indigo-700">
                    {s.age_band === 'child' ? '2 a 10 años' : '11 a 17 años'}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">
                    Fase {s.active_phase}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <Link className="btn-primary grow" to={`/alumno/${s.id}`}>Practicar</Link>
              <Link className="btn-soft grow" to={`/seguimiento/${s.id}`}>Seguimiento</Link>
            </div>
          </li>
        ))}
      </ul>
      {data?.length === 0 && <p className="my-4">{therapist ? 'Todavía no vinculaste alumnos.' : 'Creá el primer perfil para empezar.'}</p>}
      {!therapist && (adding
        ? <StudentForm onDone={() => { setAdding(false); void reload(); }} />
        : <button className="btn-primary mt-4" onClick={() => setAdding(true)}>+ Agregar hijo o hija</button>)}
    </Page>
  );
}
