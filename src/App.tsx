import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute, RequireRole } from './components/ProtectedRoute';
import { AuthProvider } from './lib/auth';
import { missingEnv } from './lib/supabase';
import { AuthPage, NewPassword } from './pages/AuthPages';
import { ConfigMissing } from './pages/ConfigMissing';
import { Dashboard } from './pages/Dashboard';
import { Plans } from './pages/Plans';
import { Play } from './pages/Play';
import { Printables } from './pages/Printables';
import { Tracking } from './pages/Tracking';

export function App() {
  if (missingEnv.length) return <ConfigMissing missing={missingEnv} />;
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/ingresar" element={<AuthPage key="login" mode="login" />} />
          <Route path="/registro" element={<AuthPage key="register" mode="register" />} />
          <Route path="/recuperar" element={<AuthPage key="reset" mode="reset" />} />
          <Route path="/nueva-clave" element={<NewPassword />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/seguimiento/:id" element={<Tracking />} />
            <Route path="/alumno/:id" element={<Play />} />
            <Route path="/alumno/:id/:module" element={<Play />} />
            <Route path="/imprimir/:id" element={<Printables />} />
            <Route element={<RequireRole role="parent" />}>
              <Route path="/planes" element={<Plans />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
