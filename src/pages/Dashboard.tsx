import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AVATARS, Avatar, ErrorBox, Page, Spinner, getStudentAgeLabel, useLoad } from '../components/ui';
import { useAuth } from '../lib/auth';
import { listStudents } from '../lib/data';
import type { Student } from '../lib/database.types';
import { errorText, supabase } from '../lib/supabase';
import { StudentForm } from './StudentForm';

export function Dashboard() {
  const { profile } = useAuth();
  const therapist = profile?.role === 'therapist';
  const { data, error, reload } = useLoad(listStudents, []);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [code, setCode] = useState('');
  const [fail, setFail] = useState<string>();

  const redeem = async (e: FormEvent) => {
    e.preventDefault();
    const { error: err } = await supabase.rpc('redeem_invite_code', { p_code: code });
    setFail(err ? errorText(err) : undefined);
    if (!err) { setCode(''); await reload(); }
  };

  const remove = async (s: Student) => {
    if (!window.confirm(`¿Eliminar el perfil de ${s.display_name}?`)) return;
    const { error: err } = await supabase.from('students').delete().eq('id', s.id);
    if (err) setFail(errorText(err));
    else await reload();
  };

  return (
    <Page title={therapist ? 'Mis alumnos' : 'Mi familia'}>
      <div className="mb-6 rounded-3xl bg-gradient-to-r from-teal-700 via-teal-600 to-amber-500 p-5 text-white shadow-sm">
        <p className="text-xs font-extrabold tracking-widest uppercase text-teal-100">
          {therapist ? 'Panel clínico' : 'Panel familiar'}
        </p>
        <p className="mt-1 text-lg font-bold">
          {therapist
            ? 'Seguí el progreso de tus alumnos y ajustá sus fases.'
            : 'Elegí un perfil para practicar o configurá su edad, avatar y fases.'}
        </p>
      </div>

      <ErrorBox text={error ?? fail} />
      {therapist && (
        <form onSubmit={(e) => void redeem(e)} className="card mb-5 flex flex-wrap gap-2">
          <label className="grow font-bold text-slate-700">
            Código que te dio la familia
            <input className="input mt-1 uppercase" required value={code} onChange={(e) => setCode(e.target.value)} />
          </label>
          <button className="btn-primary self-end bg-teal-700 hover:bg-teal-800">Vincular alumno</button>
        </form>
      )}
      {!data && !error && <Spinner />}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data?.map((s) => {
          const accent = AVATARS[s.avatar_style]?.accent ?? 'border-t-teal-500';
          return (
            <li key={s.id} className={`card flex flex-col justify-between border-t-8 ${accent} transition hover:shadow-md`}>
              <div className="mb-4 flex items-center gap-4">
                <Avatar studentId={s.id} name={s.display_name} band={s.age_band} style={s.avatar_style} />
                <div>
                  <p className="text-xl font-black text-slate-900">{s.display_name}</p>
                  <div className="mt-1 flex flex-wrap gap-1.5 text-xs font-bold">
                    <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-teal-800">
                      {getStudentAgeLabel(s.id, s.age_band)}
                    </span>
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-amber-800">
                      Fase {s.active_phase}
                    </span>
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Link className="btn-primary grow bg-teal-700 hover:bg-teal-800" to={`/alumno/${s.id}`}>Practicar</Link>
                  <Link className="btn-soft grow" to={`/seguimiento/${s.id}`}>Seguimiento</Link>
                </div>
                {!therapist && (
                  <div className="flex gap-2 text-sm">
                    <button type="button" className="btn-soft min-h-9 grow py-1.5 text-xs" onClick={() => { setAdding(false); setEditing(s); }}>
                      Editar
                    </button>
                    <button type="button" className="btn-soft min-h-9 grow border-rose-200 py-1.5 text-xs text-rose-700 hover:border-rose-400 hover:text-rose-800" onClick={() => void remove(s)}>
                      Eliminar
                    </button>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {data?.length === 0 && <p className="my-4 font-semibold text-slate-600">{therapist ? 'Todavía no vinculaste alumnos.' : 'Creá el primer perfil para empezar.'}</p>}
      {!therapist && editing && (
        <div className="mt-6">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-lg font-black text-slate-900">Editando a {editing.display_name}</h2>
            <button type="button" className="btn-soft min-h-9 py-1 text-sm" onClick={() => setEditing(null)}>Cancelar</button>
          </div>
          <StudentForm key={editing.id} student={editing} onDone={() => { setEditing(null); void reload(); }} />
        </div>
      )}
      {!therapist && !editing && (adding
        ? <StudentForm onDone={() => { setAdding(false); void reload(); }} />
        : <button className="btn-primary mt-5 bg-teal-700 hover:bg-teal-800" onClick={() => setAdding(true)}>+ Agregar hijo o hija</button>)}
    </Page>
  );
}
