-- KREATIVA: enlaces profesionales visibles en el perfil público.
-- Ejecutar después de 202611100002_profile_customization.sql.

begin;

alter table public.profiles
  add column if not exists contact_links jsonb not null default '[]'::jsonb;

alter table public.profiles
  drop constraint if exists profiles_contact_links_array_check;

alter table public.profiles
  add constraint profiles_contact_links_array_check
  check (jsonb_typeof(contact_links) = 'array');

grant select (contact_links) on table public.profiles to anon, authenticated;

drop function if exists public.get_my_creative_profile();
create function public.get_my_creative_profile()
returns table (
  bio text,
  full_bio text,
  location text,
  avatar_url text,
  banner_url text,
  theme_primary text,
  theme_background text,
  skills text[],
  portfolio_urls text[],
  contact_links jsonb
)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    coalesce(freelancer.bio, ''),
    coalesce(freelancer.full_bio, ''),
    coalesce(profile.location, ''),
    coalesce(profile.avatar_url, ''),
    coalesce(profile.banner_url, ''),
    coalesce(profile.theme_primary, '#c6ff00'),
    coalesce(profile.theme_background, '#121216'),
    coalesce((
      select array_agg(skill.name order by lower(skill.name), skill.id)
      from public.freelancer_skills as freelancer_skill
      join public.skills as skill on skill.id = freelancer_skill.skill_id
      where freelancer_skill.freelancer_id = profile.id
    ), array[]::text[]),
    coalesce((
      select array_agg(portfolio.image_url order by portfolio.display_order, portfolio.id)
      from public.portfolio_images as portfolio
      where portfolio.freelancer_id = profile.id
    ), array[]::text[]),
    coalesce(profile.contact_links, '[]'::jsonb)
  from public.profiles as profile
  left join public.freelancer_profiles as freelancer on freelancer.profile_id = profile.id
  where profile.id = (select auth.uid());
$function$;

revoke all on function public.get_my_creative_profile() from public;
grant execute on function public.get_my_creative_profile() to authenticated;

create or replace function public.save_creative_profile(
  p_bio text,
  p_full_bio text,
  p_location text,
  p_avatar_url text,
  p_banner_url text,
  p_theme_primary text,
  p_theme_background text,
  p_skills text[],
  p_portfolio_urls text[],
  p_contact_links jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_primary text := lower(trim(coalesce(p_theme_primary, '#c6ff00')));
  v_background text := lower(trim(coalesce(p_theme_background, '#121216')));
  v_contacts jsonb := coalesce(p_contact_links, '[]'::jsonb);
begin
  if v_user_id is null then
    raise exception 'Debes iniciar sesión para configurar tu perfil.' using errcode = '42501';
  end if;
  if jsonb_typeof(v_contacts) <> 'array' or jsonb_array_length(v_contacts) > 8 then
    raise exception 'Puedes agregar hasta 8 enlaces de contacto.' using errcode = '22023';
  end if;
  if v_primary !~ '^#[0-9a-f]{6}$' or v_background !~ '^#[0-9a-f]{6}$' then
    raise exception 'Los colores deben usar formato hexadecimal de seis caracteres.' using errcode = '22023';
  end if;

  perform public.save_creative_profile(
    p_bio, p_full_bio, p_location, p_avatar_url, p_skills, p_portfolio_urls
  );

  update public.profiles
  set contact_links = v_contacts,
      banner_url = nullif(trim(coalesce(p_banner_url, '')), ''),
      theme_primary = v_primary,
      theme_background = v_background,
      updated_at = now()
  where id = v_user_id;
end;
$function$;

revoke all on function public.save_creative_profile(text, text, text, text, text, text, text, text[], text[], jsonb) from public;
grant execute on function public.save_creative_profile(text, text, text, text, text, text, text, text[], text[], jsonb) to authenticated;

notify pgrst, 'reload schema';
commit;
