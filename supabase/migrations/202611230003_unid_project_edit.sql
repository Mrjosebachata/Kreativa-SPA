begin;

create or replace function public.update_unid_project(
  p_id uuid,
  p_title text,
  p_category text,
  p_tags text[],
  p_cover_url text,
  p_description text,
  p_project_url text default null
) returns setof public.unid_projects
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_user_id uuid := auth.uid();
  v_row public.unid_projects;
begin
  if v_user_id is null then
    raise exception 'Debes iniciar sesión para editar un proyecto.' using errcode = '42501';
  end if;

  update public.unid_projects
  set title = trim(p_title),
      category = coalesce(nullif(trim(p_category), ''), 'Otros'),
      tags = coalesce(p_tags, '{}'),
      cover_url = trim(p_cover_url),
      description = trim(p_description),
      project_url = nullif(trim(coalesce(p_project_url, '')), ''),
      updated_at = now()
  where id = p_id and student_id = v_user_id
  returning * into v_row;

  if not found then
    raise exception 'No tienes permiso para editar este proyecto.' using errcode = '42501';
  end if;

  return next v_row;
end;
$function$;

revoke all on function public.update_unid_project(uuid, text, text, text[], text, text, text) from public;
grant execute on function public.update_unid_project(uuid, text, text, text[], text, text, text) to authenticated;

commit;
