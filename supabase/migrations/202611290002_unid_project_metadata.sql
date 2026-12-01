begin;

create table if not exists public.unid_project_links (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.unid_projects(id) on delete cascade,
  platform text not null,
  url text not null,
  display_order smallint not null default 1 check (display_order between 1 and 8),
  created_at timestamptz not null default now(),
  unique (project_id, display_order)
);

create table if not exists public.unid_project_collaborators (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.unid_projects(id) on delete cascade,
  name text not null,
  contact_url text,
  display_order smallint not null default 1 check (display_order between 1 and 8),
  created_at timestamptz not null default now(),
  unique (project_id, display_order)
);

alter table public.unid_project_links enable row level security;
alter table public.unid_project_collaborators enable row level security;

grant select on public.unid_project_links, public.unid_project_collaborators to anon, authenticated;
grant insert, update, delete on public.unid_project_links, public.unid_project_collaborators to authenticated;

drop policy if exists "Public can view published UNID project links" on public.unid_project_links;
create policy "Public can view published UNID project links" on public.unid_project_links for select to anon, authenticated using (exists (select 1 from public.unid_projects p where p.id = project_id and p.is_published = true));
drop policy if exists "Students can manage their UNID project links" on public.unid_project_links;
create policy "Students can manage their UNID project links" on public.unid_project_links for all to authenticated using (exists (select 1 from public.unid_projects p where p.id = project_id and p.student_id = auth.uid())) with check (exists (select 1 from public.unid_projects p where p.id = project_id and p.student_id = auth.uid()));

drop policy if exists "Public can view published UNID project collaborators" on public.unid_project_collaborators;
create policy "Public can view published UNID project collaborators" on public.unid_project_collaborators for select to anon, authenticated using (exists (select 1 from public.unid_projects p where p.id = project_id and p.is_published = true));
drop policy if exists "Students can manage their UNID project collaborators" on public.unid_project_collaborators;
create policy "Students can manage their UNID project collaborators" on public.unid_project_collaborators for all to authenticated using (exists (select 1 from public.unid_projects p where p.id = project_id and p.student_id = auth.uid())) with check (exists (select 1 from public.unid_projects p where p.id = project_id and p.student_id = auth.uid()));

commit;
