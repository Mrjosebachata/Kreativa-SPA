-- Migración segura para agregar student_unid sobre un esquema de autenticación
-- que ya existe. No reemplaza funciones ni políticas del equipo.

begin;

-- 1. La tabla profiles ya existe en el esquema actual.
alter table public.profiles
  drop constraint if exists profiles_account_role_check;

alter table public.profiles
  add constraint profiles_account_role_check
  check (account_role in ('user', 'admin', 'student_unid'));

-- 2. Clasifica las cuentas UNID que ya existen.
update public.profiles
set account_role = 'student_unid'
where account_role <> 'admin'
  and (
    lower(split_part(coalesce(email, ''), '@', 2)) = 'unid.mx'
    or lower(split_part(coalesce(email, ''), '@', 2)) like '%.unid.mx'
  );

-- 3. Clasifica automáticamente los perfiles nuevos sin tocar el trigger
--    existente que crea perfiles desde auth.users.
create or replace function public.assign_student_unid_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  email_domain text;
begin
  email_domain := lower(split_part(coalesce(new.email, ''), '@', 2));

  if new.account_role <> 'admin' then
    new.account_role := case
      when email_domain = 'unid.mx' or email_domain like '%.unid.mx'
        then 'student_unid'
      else 'user'
    end;
  end if;

  return new;
end;
$function$;

drop trigger if exists assign_student_unid_role_on_profile on public.profiles;

create trigger assign_student_unid_role_on_profile
  before insert or update of email on public.profiles
  for each row execute function public.assign_student_unid_role();

-- 4. Función propia de KREATIVA para leer el perfil actual.
create or replace function public.get_my_profile_for_kreativa()
returns table (
  id uuid,
  email text,
  full_name text,
  avatar_url text,
  marketplace_role text,
  account_role text,
  location text,
  phone text
)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    profile.id,
    profile.email,
    profile.full_name,
    profile.avatar_url,
    profile.role as marketplace_role,
    profile.account_role,
    profile.location,
    profile.phone
  from public.profiles as profile
  where profile.id = (select auth.uid());
$function$;

revoke all on function public.assign_student_unid_role() from public;
revoke all on function public.get_my_profile_for_kreativa() from public;
grant execute on function public.get_my_profile_for_kreativa() to authenticated;

commit;
