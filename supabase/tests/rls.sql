-- Pruebas de RLS. Requiere shim.sql + schema.sql en una base LOCAL vacía.
\set ON_ERROR_STOP 1
\set QUIET 1
insert into auth.users values
 ('00000000-0000-0000-0000-00000000000a','a@x.com','{"role":"parent"}'),
 ('00000000-0000-0000-0000-00000000000b','b@x.com','{"role":"parent"}'),
 ('00000000-0000-0000-0000-00000000000c','t@x.com','{"role":"therapist"}'),
 ('00000000-0000-0000-0000-00000000000d','g@x.com','{}');

create or replace function pg_temp.check(ok boolean, msg text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'FALLA: %', msg; end if; raise notice 'OK  %', msg; end $$;
create or replace function pg_temp.fails(q text, msg text) returns void language plpgsql as $$
declare n bigint;
begin
  begin execute q; get diagnostics n = row_count; exception when others then raise notice 'OK  %', msg; return; end;
  if n > 0 then raise exception 'FALLA: %', msg; end if; raise notice 'OK  %', msg;
end $$;
grant execute on all functions in schema pg_temp to authenticated;

set role authenticated;
-- padre A
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
insert into public.students (parent_id, display_name) values (auth.uid(), 'ANA');
select id as sid, therapist_invite_code as code from public.students \gset
insert into public.progress_events (student_id, module_key, step_key) values (:'sid','vowels','v1');
insert into public.home_routine_logs (student_id, activity_note) values (:'sid','Puso la mesa');
select public.request_subscription('annual','mercadopago');
insert into storage.objects (bucket_id,name) values ('media', :'sid' || '/foto.jpg');
select pg_temp.fails($q$update public.subscriptions set status='active'$q$, 'padre no puede activar su suscripción');
select pg_temp.fails($q$insert into public.subscriptions(parent_id,provider,plan_interval,status) values (auth.uid(),'stripe','annual','active')$q$, 'padre no puede insertar suscripciones');
select pg_temp.fails($q$update public.profiles set role='therapist'$q$, 'no se puede cambiar el rol');
select pg_temp.fails($q$select public.choose_role('therapist')$q$, 'rol confirmado no se reelige');

-- padre B no ve nada de A
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select pg_temp.check((select count(*) from public.students)=0, 'padre B no ve alumnos ajenos');
select pg_temp.check((select count(*) from public.progress_events)=0, 'padre B no ve progreso ajeno');
select pg_temp.check((select count(*) from public.student_step_summary)=0, 'la vista respeta RLS');
select pg_temp.check((select count(*) from public.subscriptions)=0, 'padre B no ve suscripción ajena');
select pg_temp.check((select count(*) from storage.objects)=0, 'padre B no ve fotos ajenas');
select pg_temp.fails(format('insert into public.progress_events(student_id,module_key,step_key) values (%L,''a'',''b'')', :'sid'), 'padre B no escribe progreso ajeno');
select pg_temp.fails(format('update public.students set display_name=''X'' where id=%L', :'sid'), 'padre B no edita alumno ajeno');
select pg_temp.fails(format('select public.redeem_invite_code(%L)', :'code'), 'un padre no puede canjear códigos');

-- psicopedagoga
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';
select pg_temp.check((select count(*) from public.students)=0, 'sin vínculo no ve alumnos');
select public.redeem_invite_code(:'code');
select pg_temp.check((select count(*) from public.students)=1, 'con código ve al alumno');
select pg_temp.check((select count(*) from public.progress_events)=1, 've el progreso');
select pg_temp.check((select count(*) from public.subscriptions)=0, 'no ve facturación');
update public.students set active_phase=2, enabled_consonants='{M,P,T}' where id=:'sid';
select pg_temp.check((select active_phase from public.students)=2, 'cambia fase y consonantes');
select pg_temp.fails($q$update public.students set display_name='Z'$q$, 'no cambia el nombre');
select pg_temp.fails($q$update public.students set enabled_modules='{}'$q$, 'no cambia módulos');
select pg_temp.fails($q$delete from public.students$q$, 'no borra alumnos');
select pg_temp.fails(format('insert into public.home_routine_logs(student_id,activity_note) values (%L,''x'')', :'sid'), 'no registra rutinas del hogar');
select pg_temp.fails($q$select public.request_subscription('annual','stripe')$q$, 'no pide suscripciones');

-- revocar
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
select id as link from public.therapist_student_links \gset
select public.revoke_therapist(:'link');
select pg_temp.check((select therapist_invite_code from public.students) <> :'code', 'revocar cambia el código');
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';
select pg_temp.check((select count(*) from public.students)=0, 'revocada no ve al alumno');
select pg_temp.fails(format('select public.redeem_invite_code(%L)', :'code'), 'el código viejo no sirve');

-- OAuth: elige rol una vez
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000d';
select public.choose_role('therapist');
select pg_temp.check(public.my_role()='therapist', 'usuario OAuth elige rol');

reset role; set role anon;
select pg_temp.fails($q$select * from public.students$q$, 'anónimo sin acceso');
