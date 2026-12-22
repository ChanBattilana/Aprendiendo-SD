-- Esquema idempotente. Se puede ejecutar varias veces en el SQL Editor de Supabase.
create extension if not exists pgcrypto;

create or replace function public.set_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

create or replace function public.new_invite_code() returns text language sql volatile set search_path = '' as $$
  select upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'parent' check (role in ('parent','therapist')),
  role_confirmed boolean not null default false,
  full_name text not null default '',
  email text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.profiles(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 40),
  age_band text not null default 'child' check (age_band in ('child','teen')),
  avatar_style text not null default 'sol',
  active_phase int not null default 0 check (active_phase between 0 and 3),
  enabled_modules text[] not null default array['posture','calendar','vowels','syllables','articulemes','emotions','words','tracing','math'],
  enabled_consonants text[] not null default array['M','P'],
  therapist_invite_code text not null unique default public.new_invite_code(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.therapist_student_links (
  id uuid primary key default gen_random_uuid(),
  therapist_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  status text not null default 'active' check (status in ('active','revoked')),
  created_at timestamptz not null default now(),
  unique (therapist_id, student_id)
);

-- Una fila por intento real.
create table if not exists public.progress_events (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  module_key text not null,
  step_key text not null,
  attempts int not null default 1 check (attempts > 0),
  completed boolean not null default false,
  last_score numeric(5,2) check (last_score between 0 and 100),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.home_routine_logs (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  recorded_by uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  activity_note text not null check (char_length(btrim(activity_note)) between 1 and 500),
  completed_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null check (provider in ('mercadopago','stripe')),
  external_subscription_id text,
  plan_interval text not null check (plan_interval in ('monthly','quarterly','annual')),
  status text not null default 'pending' check (status in ('pending','active','past_due','canceled')),
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- student_id null = material global (solo lo administra service_role).
create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.students(id) on delete cascade,
  category text not null check (category in ('word','emotion','articuleme','portrait')),
  label text not null,
  image_url text,
  audio_url text,
  age_band text check (age_band in ('child','teen')),
  is_real_photo boolean not null default true
);

create index if not exists students_parent_idx on public.students(parent_id);
create index if not exists links_student_idx on public.therapist_student_links(student_id, status);
create index if not exists progress_student_idx on public.progress_events(student_id, created_at desc);
create index if not exists progress_step_idx on public.progress_events(student_id, module_key, step_key);
create index if not exists routine_student_idx on public.home_routine_logs(student_id, completed_at desc);
create index if not exists subs_parent_idx on public.subscriptions(parent_id);
create unique index if not exists subs_external_idx on public.subscriptions(provider, external_subscription_id);
create index if not exists media_student_idx on public.media_assets(student_id, category);
create unique index if not exists media_global_idx on public.media_assets(category, label) where student_id is null;

drop trigger if exists profiles_updated on public.profiles;
create trigger profiles_updated before update on public.profiles for each row execute function public.set_updated_at();
drop trigger if exists students_updated on public.students;
create trigger students_updated before update on public.students for each row execute function public.set_updated_at();
drop trigger if exists progress_updated on public.progress_events;
create trigger progress_updated before update on public.progress_events for each row execute function public.set_updated_at();
drop trigger if exists subs_updated on public.subscriptions;
create trigger subs_updated before update on public.subscriptions for each row execute function public.set_updated_at();

-- Alta automática del perfil.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
declare wanted text := new.raw_user_meta_data->>'role';
begin
  insert into public.profiles (id, email, full_name, role, role_confirmed)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''),
    case when wanted = 'therapist' then 'therapist' else 'parent' end,
    coalesce(wanted in ('parent','therapist'), false)
  )
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Helpers security definer: evitan recursión entre políticas.
create or replace function public.is_parent_of(sid uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.students s where s.id = sid and s.parent_id = auth.uid())
$$;
create or replace function public.is_therapist_of(sid uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.therapist_student_links l
    where l.student_id = sid and l.therapist_id = auth.uid() and l.status = 'active')
$$;
create or replace function public.can_access_student(sid uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_parent_of(sid) or public.is_therapist_of(sid)
$$;
create or replace function public.my_role() returns text language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = auth.uid()
$$;

-- La psicopedagoga solo puede cambiar fase y consonantes.
create or replace function public.guard_student_update() returns trigger language plpgsql set search_path = '' as $$
begin
  if auth.uid() is null then return new; end if;
  if new.parent_id is distinct from old.parent_id or new.id is distinct from old.id then
    raise exception 'NO SE PUEDE CAMBIAR EL TITULAR';
  end if;
  if auth.uid() <> old.parent_id and (
       new.display_name is distinct from old.display_name or new.age_band is distinct from old.age_band
    or new.avatar_style is distinct from old.avatar_style or new.enabled_modules is distinct from old.enabled_modules
    or new.therapist_invite_code is distinct from old.therapist_invite_code) then
    raise exception 'LA PSICOPEDAGOGA SOLO PUEDE CAMBIAR FASE Y CONSONANTES';
  end if;
  return new;
end $$;
drop trigger if exists students_guard on public.students;
create trigger students_guard before update on public.students for each row execute function public.guard_student_update();

-- Elegir rol una sola vez (registro con Google / Microsoft).
create or replace function public.choose_role(p_role text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_role not in ('parent','therapist') then raise exception 'ROL INVÁLIDO'; end if;
  update public.profiles set role = p_role, role_confirmed = true where id = auth.uid() and not role_confirmed;
  if not found then raise exception 'EL ROL YA FUE ELEGIDO'; end if;
end $$;

create or replace function public.redeem_invite_code(p_code text) returns uuid language plpgsql security definer set search_path = '' as $$
declare sid uuid;
begin
  if public.my_role() is distinct from 'therapist' then raise exception 'SOLO PARA PSICOPEDAGOGAS'; end if;
  select id into sid from public.students where therapist_invite_code = upper(btrim(p_code));
  if sid is null then raise exception 'CÓDIGO NO VÁLIDO'; end if;
  insert into public.therapist_student_links (therapist_id, student_id, status) values (auth.uid(), sid, 'active')
  on conflict (therapist_id, student_id) do update set status = 'active';
  return sid;
end $$;

-- Revocar cambia el código, para que no pueda volver a usarse.
create or replace function public.revoke_therapist(p_link uuid) returns void language plpgsql security definer set search_path = '' as $$
declare sid uuid;
begin
  select student_id into sid from public.therapist_student_links where id = p_link;
  if sid is null or not public.is_parent_of(sid) then raise exception 'NO AUTORIZADO'; end if;
  update public.therapist_student_links set status = 'revoked' where id = p_link;
  update public.students set therapist_invite_code = public.new_invite_code() where id = sid;
end $$;

-- El cliente solo puede dejar un pedido 'pending'. Activar es tarea del webhook.
create or replace function public.request_subscription(p_interval text, p_provider text) returns uuid language plpgsql security definer set search_path = '' as $$
declare sub uuid;
begin
  if public.my_role() is distinct from 'parent' then raise exception 'SOLO PARA TUTORES'; end if;
  delete from public.subscriptions where parent_id = auth.uid() and status = 'pending';
  insert into public.subscriptions (parent_id, provider, plan_interval) values (auth.uid(), p_provider, p_interval) returning id into sub;
  return sub;
end $$;

create or replace view public.student_step_summary with (security_invoker = true) as
  select student_id, module_key, step_key,
         count(*)::int as tries,
         count(*) filter (where completed)::int as successes,
         max(created_at) as last_at
  from public.progress_events group by student_id, module_key, step_key;

alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.therapist_student_links enable row level security;
alter table public.progress_events enable row level security;
alter table public.home_routine_logs enable row level security;
alter table public.subscriptions enable row level security;
alter table public.media_assets enable row level security;

-- Privilegios mínimos (RLS filtra además las filas).
revoke all on public.profiles, public.students, public.therapist_student_links, public.progress_events,
  public.home_routine_logs, public.subscriptions, public.media_assets, public.student_step_summary from anon, authenticated;
grant select on public.profiles, public.students, public.therapist_student_links, public.progress_events,
  public.home_routine_logs, public.subscriptions, public.media_assets, public.student_step_summary to authenticated;
grant update (full_name) on public.profiles to authenticated;
grant insert (parent_id, display_name, age_band, avatar_style, active_phase, enabled_modules, enabled_consonants) on public.students to authenticated;
grant update (display_name, age_band, avatar_style, active_phase, enabled_modules, enabled_consonants) on public.students to authenticated;
grant delete on public.students, public.media_assets to authenticated;
grant insert on public.progress_events, public.home_routine_logs, public.media_assets to authenticated;
grant all on public.profiles, public.students, public.therapist_student_links, public.progress_events,
  public.home_routine_logs, public.subscriptions, public.media_assets, public.student_step_summary to service_role;

revoke execute on function public.choose_role(text), public.redeem_invite_code(text), public.revoke_therapist(uuid),
  public.request_subscription(text, text) from public, anon;
grant execute on function public.choose_role(text), public.redeem_invite_code(text), public.revoke_therapist(uuid),
  public.request_subscription(text, text) to authenticated;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated using (
  id = auth.uid() or exists (select 1 from public.therapist_student_links l
    where l.therapist_id = profiles.id and public.is_parent_of(l.student_id)));
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists students_select on public.students;
create policy students_select on public.students for select to authenticated using (parent_id = auth.uid() or public.is_therapist_of(id));
drop policy if exists students_insert on public.students;
create policy students_insert on public.students for insert to authenticated with check (parent_id = auth.uid() and public.my_role() = 'parent');
drop policy if exists students_update on public.students;
create policy students_update on public.students for update to authenticated
  using (parent_id = auth.uid() or public.is_therapist_of(id)) with check (parent_id = auth.uid() or public.is_therapist_of(id));
drop policy if exists students_delete on public.students;
create policy students_delete on public.students for delete to authenticated using (parent_id = auth.uid());

drop policy if exists links_select on public.therapist_student_links;
create policy links_select on public.therapist_student_links for select to authenticated using (therapist_id = auth.uid() or public.is_parent_of(student_id));

drop policy if exists progress_select on public.progress_events;
create policy progress_select on public.progress_events for select to authenticated using (public.can_access_student(student_id));
drop policy if exists progress_insert on public.progress_events;
create policy progress_insert on public.progress_events for insert to authenticated with check (public.can_access_student(student_id));

drop policy if exists routine_select on public.home_routine_logs;
create policy routine_select on public.home_routine_logs for select to authenticated using (public.can_access_student(student_id));
drop policy if exists routine_insert on public.home_routine_logs;
create policy routine_insert on public.home_routine_logs for insert to authenticated with check (public.is_parent_of(student_id) and recorded_by = auth.uid());

drop policy if exists subs_select on public.subscriptions;
create policy subs_select on public.subscriptions for select to authenticated using (parent_id = auth.uid() and public.my_role() = 'parent');

drop policy if exists media_select on public.media_assets;
create policy media_select on public.media_assets for select to authenticated using (student_id is null or public.can_access_student(student_id));
drop policy if exists media_insert on public.media_assets;
create policy media_insert on public.media_assets for insert to authenticated with check (student_id is not null and public.is_parent_of(student_id));
drop policy if exists media_delete on public.media_assets;
create policy media_delete on public.media_assets for delete to authenticated using (student_id is not null and public.is_parent_of(student_id));

-- Storage: fotos privadas por alumno (carpeta = id del alumno) y audios públicos.
insert into storage.buckets (id, name, public) values ('media','media',false) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('audio','audio',true) on conflict (id) do nothing;

create or replace function public.folder_student(object_name text) returns uuid language plpgsql immutable set search_path = '' as $$
begin return split_part(object_name, '/', 1)::uuid; exception when others then return null; end $$;

drop policy if exists media_obj_select on storage.objects;
create policy media_obj_select on storage.objects for select to authenticated
  using (bucket_id = 'media' and public.can_access_student(public.folder_student(name)));
drop policy if exists media_obj_insert on storage.objects;
create policy media_obj_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.is_parent_of(public.folder_student(name)));
drop policy if exists media_obj_delete on storage.objects;
create policy media_obj_delete on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.is_parent_of(public.folder_student(name)));
