import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const missingEnv = [!url && 'VITE_SUPABASE_URL', !key && 'VITE_SUPABASE_ANON_KEY'].filter(Boolean) as string[];

// Con variables faltantes la app muestra la pantalla de configuración y nunca usa este cliente.
export const supabase = createClient<Database>(url || 'http://sin-configurar.invalid', key || 'sin-configurar', {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' },
});

export const redirect = (path = '/') => `${window.location.origin}${path}`;

const ERRORS: [RegExp, string][] = [
  [/invalid login credentials/i, 'Email o contraseña incorrectos.'],
  [/email not confirmed/i, 'Todavía no confirmaste tu email. Revisá tu correo.'],
  [/already registered/i, 'Ese email ya está registrado.'],
  [/password should be|weak password/i, 'La contraseña es demasiado débil (mínimo 8 caracteres).'],
  [/rate limit/i, 'Demasiados intentos. Esperá unos minutos.'],
  [/provider is not enabled/i, 'Ese proveedor no está habilitado en Supabase.'],
  [/failed to fetch|network/i, 'No hay conexión con el servidor.'],
];
export const errorText = (e: { message: string }) => ERRORS.find(([r]) => r.test(e.message))?.[1] ?? e.message;
