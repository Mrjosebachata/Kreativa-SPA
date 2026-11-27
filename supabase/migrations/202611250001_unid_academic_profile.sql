-- Carrera y cuatrimestre académico del perfil UNID.
begin;

alter table public.profiles
  add column if not exists unid_career text,
  add column if not exists unid_quarter smallint;

do $migration$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and conname = 'profiles_unid_quarter_check'
  ) then
    alter table public.profiles
      add constraint profiles_unid_quarter_check
      check (unid_quarter is null or unid_quarter between 1 and 9);
  end if;
end
$migration$;

grant select (unid_career, unid_quarter) on public.profiles to anon, authenticated;
grant update (unid_career, unid_quarter) on public.profiles to authenticated;

-- El contexto autenticado también necesita estos datos para precargar
-- correctamente la pantalla "Configurar perfil creativo".
drop function if exists public.get_my_profile_for_kreativa();

create function public.get_my_profile_for_kreativa()
returns table (
  id uuid,
  email text,
  full_name text,
  avatar_url text,
  marketplace_role text,
  account_role text,
  location text,
  phone text,
  unid_career text,
  unid_quarter smallint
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
    profile.phone,
    profile.unid_career,
    profile.unid_quarter
  from public.profiles as profile
  where profile.id = (select auth.uid());
$function$;

revoke all on function public.get_my_profile_for_kreativa() from public;
grant execute on function public.get_my_profile_for_kreativa() to authenticated;

commit;
