-- Agrega el rol student_unid y lo asigna automáticamente a correos UNID.
-- Ejecutar después de 202607230001_auth_and_rls.sql.

begin;

alter table public.profiles
  drop constraint if exists profiles_account_role_check;

alter table public.profiles
  add constraint profiles_account_role_check
  check (account_role in ('user', 'admin', 'student_unid'));

-- Conserva administradores y clasifica las cuentas institucionales existentes.
update public.profiles
set account_role = case
  when account_role = 'admin' then 'admin'
  when lower(split_part(coalesce(email, ''), '@', 2)) = 'unid.mx'
    or lower(split_part(coalesce(email, ''), '@', 2)) like '%.unid.mx'
    then 'student_unid'
  else 'user'
end;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  email_domain text;
begin
  email_domain := lower(split_part(coalesce(new.email, ''), '@', 2));

  insert into public.profiles (
    id,
    email,
    full_name,
    role,
    account_role
  )
  values (
    new.id,
    new.email,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Usuario'
    ),
    'client',
    case
      when email_domain = 'unid.mx' or email_domain like '%.unid.mx'
        then 'student_unid'
      else 'user'
    end
  )
  on conflict (id) do nothing;

  return new;
end;
$function$;

create or replace function public.is_unid_student()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.profiles as profile
    where profile.id = (select auth.uid())
      and profile.account_role = 'student_unid'
  );
$function$;

revoke all on function public.is_unid_student() from public;
grant execute on function public.is_unid_student() to authenticated;

commit;
