-- Imágenes adicionales por gig: la primera imagen sigue siendo cover_image_url.
begin;

create table if not exists public.gig_images (
  id bigserial primary key,
  gig_id bigint not null references public.gigs(id) on delete cascade,
  image_url text not null,
  display_order smallint not null check (display_order between 1 and 4),
  created_at timestamptz not null default now(),
  unique (gig_id, display_order)
);

alter table public.gig_images enable row level security;
grant select on public.gig_images to anon, authenticated;
drop policy if exists "public_select_gig_images" on public.gig_images;
create policy "public_select_gig_images" on public.gig_images for select to anon, authenticated using (true);

create or replace function public.publish_service(
  p_title text,
  p_description text,
  p_category_id bigint,
  p_price numeric,
  p_cover_image_url text,
  p_tags text[],
  p_image_urls text[]
)
returns bigint
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_gig_id bigint;
  v_url text;
  v_position smallint := 0;
begin
  if auth.uid() is null then raise exception 'Debes iniciar sesión para publicar un servicio.' using errcode = '42501'; end if;
  if cardinality(coalesce(p_image_urls, array[]::text[])) not between 1 and 4 then raise exception 'Puedes agregar entre 1 y 4 imágenes.' using errcode = '22023'; end if;
  foreach v_url in array p_image_urls loop
    if position('/service-images/' || auth.uid()::text || '/' in v_url) = 0 then raise exception 'Una imagen no pertenece al usuario autenticado.' using errcode = '22023'; end if;
  end loop;

  v_gig_id := public.publish_service(p_title, p_description, p_category_id, p_price, p_cover_image_url, p_tags);
  foreach v_url in array p_image_urls loop
    v_position := v_position + 1;
    insert into public.gig_images(gig_id, image_url, display_order) values (v_gig_id, v_url, v_position);
  end loop;
  return v_gig_id;
end;
$function$;

revoke all on function public.publish_service(text, text, bigint, numeric, text, text[], text[]) from public;
grant execute on function public.publish_service(text, text, bigint, numeric, text, text[], text[]) to authenticated;
commit;
