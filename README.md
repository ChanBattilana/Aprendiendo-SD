# Mis Pasos

Aprendizaje y autonomía (2 a 17 años) para usar en casa y en consultorio. React + Vite + TypeScript + Tailwind + Supabase.

## Conectar Supabase (3 pasos)

1. **Base de datos:** en el SQL Editor ejecutá `supabase/schema.sql` y después `supabase/seed.sql`. Se pueden repetir. Hacelo antes de registrar usuarios.
2. **Auth:** en Authentication → URL Configuration cargá tu Site URL y agregá como Redirect URLs `http://localhost:5173/**` y tu dominio. En Providers habilitá **Google** y **Azure** con sus Client ID y Secret.
3. **Variables:** copiá `.env.example` a `.env`, completá URL y anon key, y corré `npm install && npm run dev`.

Para producción: `npm run build` y publicá `dist/` con redirección de todas las rutas a `index.html`. Configurá un SMTP propio en Supabase para los correos.

## Contenido

- **Fotos:** el tutor las sube desde Seguimiento (bucket privado `media`). "Foto y palabra" y "Emociones" se muestran solo cuando hay foto.
- **Audio:** MP3 opcionales en el bucket público `audio` o en `public/audio/`. Nombre = texto hablado sin acentos, en minúsculas y con guiones: `ma.mp3`, `mama.mp3`, `como-se-siente.mp3`. Sin MP3 se usa la voz del dispositivo.
- **Ejercicios:** `src/data/exercisesCatalog.ts`. No cambies los `id` una vez que haya progreso.

## Pagos

Elegir un plan deja una fila `pending`. **No se cobra nada**: falta crear el checkout e implementar `supabase/functions/*-webhook` (hoy responden 501). No hay funciones bloqueadas por suscripción.

## Pruebas

- `npm test`: trazado y catálogo.
- Permisos (RLS), solo en un PostgreSQL local vacío: `psql -f supabase/tests/shim.sql -f supabase/schema.sql -f supabase/tests/rls.sql`. **No ejecutar `shim.sql` en Supabase.**
