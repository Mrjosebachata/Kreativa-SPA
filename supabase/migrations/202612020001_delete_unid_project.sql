begin;

-- El propietario es el único que puede borrar su proyecto. El esquema actual
-- no usa ON DELETE CASCADE en estas tablas, por eso se eliminan explícitamente
-- los registros relacionados antes de eliminar el proyecto.
create or replace function public.delete_unid_project(p_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_user_id uuid := auth.uid();
  v_deleted_id uuid;
begin
  if v_user_id is null then
    raise exception 'Debes iniciar sesión para eliminar un proyecto.' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.unid_projects
    where id = p_id and student_id = v_user_id
  ) then
    raise exception 'No tienes permiso para eliminar este proyecto.' using errcode = '42501';
  end if;

  delete from public.unid_project_images where project_id = p_id;
  delete from public.unid_project_links where project_id = p_id;
  delete from public.unid_project_collaborators where project_id = p_id;
  delete from public.unid_projects
  where id = p_id and student_id = v_user_id
  returning id into v_deleted_id;

  return v_deleted_id;
end;
$function$;

revoke all on function public.delete_unid_project(uuid) from public;
grant execute on function public.delete_unid_project(uuid) to authenticated;
commit;
