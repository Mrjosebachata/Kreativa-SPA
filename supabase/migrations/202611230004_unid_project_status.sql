begin;

alter table public.unid_projects
  add column if not exists status text not null default 'En proceso';

alter table public.unid_projects
  drop constraint if exists unid_projects_status_check;

alter table public.unid_projects
  add constraint unid_projects_status_check
  check (status in ('En proceso', 'Implementando', 'Completado'));

drop function if exists public.create_unid_project(text, text, text[], text, text, text);
create or replace function public.create_unid_project(
  p_title text, p_category text, p_tags text[], p_cover_url text,
  p_description text, p_project_url text default null,
  p_status text default 'En proceso'
) returns setof public.unid_projects language plpgsql security definer set search_path = public as $function$
declare v_user_id uuid := auth.uid(); v_row public.unid_projects;
begin
  if v_user_id is null then raise exception 'Debes iniciar sesión para publicar un proyecto.' using errcode = '42501'; end if;
  if not exists (select 1 from public.profiles where id = v_user_id and account_role = 'student_unid') then raise exception 'Solo estudiantes UNID pueden publicar proyectos.' using errcode = '42501'; end if;
  insert into public.unid_projects(student_id, title, category, status, tags, cover_url, description, project_url)
  values (v_user_id, trim(p_title), coalesce(nullif(trim(p_category), ''), 'Otros'), coalesce(nullif(trim(p_status), ''), 'En proceso'), coalesce(p_tags, '{}'), trim(p_cover_url), trim(p_description), nullif(trim(coalesce(p_project_url, '')), '')) returning * into v_row;
  return next v_row;
end;
$function$;
revoke all on function public.create_unid_project(text, text, text[], text, text, text, text) from public;
grant execute on function public.create_unid_project(text, text, text[], text, text, text, text) to authenticated;

drop function if exists public.update_unid_project(uuid, text, text, text[], text, text, text);
create or replace function public.update_unid_project(
  p_id uuid, p_title text, p_category text, p_tags text[], p_cover_url text,
  p_description text, p_project_url text default null,
  p_status text default 'En proceso'
) returns setof public.unid_projects language plpgsql security definer set search_path = public as $function$
declare v_user_id uuid := auth.uid(); v_row public.unid_projects;
begin
  if v_user_id is null then raise exception 'Debes iniciar sesión para editar un proyecto.' using errcode = '42501'; end if;
  update public.unid_projects
  set title = trim(p_title), category = coalesce(nullif(trim(p_category), ''), 'Otros'),
      status = coalesce(nullif(trim(p_status), ''), 'En proceso'), tags = coalesce(p_tags, '{}'),
      cover_url = trim(p_cover_url), description = trim(p_description),
      project_url = nullif(trim(coalesce(p_project_url, '')), ''), updated_at = now()
  where id = p_id and student_id = v_user_id returning * into v_row;
  if not found then raise exception 'No tienes permiso para editar este proyecto.' using errcode = '42501'; end if;
  return next v_row;
end;
$function$;
revoke all on function public.update_unid_project(uuid, text, text, text[], text, text, text, text) from public;
grant execute on function public.update_unid_project(uuid, text, text, text[], text, text, text, text) to authenticated;

commit;
