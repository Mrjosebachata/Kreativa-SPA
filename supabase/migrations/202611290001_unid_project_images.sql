begin;

create table if not exists public.unid_project_images (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.unid_projects(id) on delete cascade,
  image_url text not null,
  display_order smallint not null check (display_order between 2 and 4),
  created_at timestamptz not null default now(),
  unique (project_id, display_order)
);

alter table public.unid_project_images enable row level security;

grant select on public.unid_project_images to anon, authenticated;
grant insert, update, delete on public.unid_project_images to authenticated;

drop policy if exists "Public can view published UNID project images" on public.unid_project_images;
create policy "Public can view published UNID project images"
  on public.unid_project_images for select
  to anon, authenticated
  using (exists (
    select 1 from public.unid_projects p
    where p.id = project_id and p.is_published = true
  ));

drop policy if exists "Students can add their UNID project images" on public.unid_project_images;
create policy "Students can add their UNID project images"
  on public.unid_project_images for insert
  to authenticated
  with check (exists (
    select 1 from public.unid_projects p
    where p.id = project_id and p.student_id = auth.uid()
  ));

drop policy if exists "Students can update their UNID project images" on public.unid_project_images;
create policy "Students can update their UNID project images"
  on public.unid_project_images for update
  to authenticated
  using (exists (
    select 1 from public.unid_projects p
    where p.id = project_id and p.student_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.unid_projects p
    where p.id = project_id and p.student_id = auth.uid()
  ));

drop policy if exists "Students can delete their UNID project images" on public.unid_project_images;
create policy "Students can delete their UNID project images"
  on public.unid_project_images for delete
  to authenticated
  using (exists (
    select 1 from public.unid_projects p
    where p.id = project_id and p.student_id = auth.uid()
  ));

commit;
