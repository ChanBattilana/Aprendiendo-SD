import { useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import type { Role } from '../lib/database.types';
import { errorText, supabase } from '../lib/supabase';
import { ErrorBox, Spinner } from './ui';

export function ProtectedRoute() {
  const { loading, session, profile, error, recovering, refresh, signOut } = useAuth();
  const [fail, setFail] = useState<string>();
  if (loading) return <Spinner />;
  if (!session) return <Navigate to="/ingresar" replace />;
  if (recovering) return <Navigate to="/nueva-clave" replace />;
  if (!profile) return (
    <div className="mx-auto max-w-md space-y-3 p-6">
      <ErrorBox text={error} />
      <button className="btn-primary" onClick={() => void refresh()}>Reintentar</button>{' '}
      <button className="btn-soft" onClick={() => void signOut()}>Cerrar sesión</button>
    </div>
  );
  if (!profile.role_confirmed) {
    const choose = async (p_role: Role) => {
      const { error: e } = await supabase.rpc('choose_role', { p_role });
      if (e) setFail(errorText(e)); else await refresh();
    };
    return (
      <div className="mx-auto max-w-md space-y-3 p-6">
        <h1 className="text-2xl font-black">¿Cómo vas a usar la app?</h1>
        <p>Esta elección no se puede cambiar después.</p>
        <ErrorBox text={fail} />
        <button className="btn-primary w-full" onClick={() => void choose('parent')}>Soy madre, padre o tutor</button>
        <button className="btn-soft w-full" onClick={() => void choose('therapist')}>Soy psicopedagoga/o</button>
      </div>
    );
  }
  return <Outlet />;
}

export function RequireRole({ role }: { role: Role }) {
  const { profile } = useAuth();
  return profile?.role === role ? <Outlet /> : <Navigate to="/" replace />;
}
