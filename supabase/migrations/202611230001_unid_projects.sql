-- Proyectos públicos de estudiantes UNID. No reutiliza gigs porque no son servicios comisionables.
begin;

create table if not exists public.unid_projects (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 3 and 120),
  category text not null default 'Otros',
  tags text[] not null default '{}',
  cover_url text not null,
  description text not null check (char_length(trim(description)) between 20 and 1000),
  project_url text,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.unid_projects enable row level security;
grant select on public.unid_projects to anon, authenticated;
drop policy if exists "public_select_unid_projects" on public.unid_projects;
create policy "public_select_unid_projects" on public.unid_projects for select to anon, authenticated using (is_published = true);

create or replace function public.create_unid_project(
  p_title text, p_category text, p_tags text[], p_cover_url text, p_description text, p_project_url text default null
) returns setof public.unid_projects language plpgsql security definer set search_path = public as $function$
declare v_user_id uuid := auth.uid(); v_row public.unid_projects;
begin
  if v_user_id is null then raise exception 'Debes iniciar sesión para publicar un proyecto.' using errcode = '42501'; end if;
  if not exists (select 1 from public.profiles where id = v_user_id and account_role = 'student_unid') then raise exception 'Solo estudiantes UNID pueden publicar proyectos.' using errcode = '42501'; end if;
  insert into public.unid_projects(student_id, title, category, tags, cover_url, description, project_url)
  values (v_user_id, trim(p_title), coalesce(nullif(trim(p_category), ''), 'Otros'), coalesce(p_tags, '{}'), trim(p_cover_url), trim(p_description), nullif(trim(coalesce(p_project_url, '')), '')) returning * into v_row;
  return next v_row;
end;
$function$;
revoke all on function public.create_unid_project(text, text, text[], text, text, text) from public;
grant execute on function public.create_unid_project(text, text, text[], text, text, text) to authenticated;
commit;
