-- Permite guardar el nivel académico del perfil UNID como cuatrimestre o Maestría.
begin;

alter table public.profiles
  drop constraint if exists profiles_unid_quarter_check;

alter table public.profiles
  alter column unid_quarter type text using unid_quarter::text;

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
  unid_quarter text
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
