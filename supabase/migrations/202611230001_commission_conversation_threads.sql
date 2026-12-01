-- Una conversación por par de cuentas; cada solicitud conserva su comisión.
-- No elimina ni mueve conversaciones o mensajes anteriores.
begin;

alter table public.messages
  add column if not exists commission_id bigint references public.commissions(id) on delete set null;

create index if not exists messages_commission_id_idx
  on public.messages (commission_id)
  where commission_id is not null;

create or replace function public.check_message_commission_pair()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_client_id uuid;
  v_freelancer_id uuid;
  v_thread_client_id uuid;
  v_thread_freelancer_id uuid;
begin
  if new.commission_id is null then return new; end if;

  select commission.client_id, commission.freelancer_id
  into v_client_id, v_freelancer_id
  from public.commissions as commission
  where commission.id = new.commission_id;

  select conversation.client_id, conversation.freelancer_id
  into v_thread_client_id, v_thread_freelancer_id
  from public.conversations as conversation
  where conversation.id = new.conversation_id;

  if v_client_id is null or v_thread_client_id is null
     or new.sender_id <> v_client_id
     or least(v_client_id, v_freelancer_id) <> least(v_thread_client_id, v_thread_freelancer_id)
     or greatest(v_client_id, v_freelancer_id) <> greatest(v_thread_client_id, v_thread_freelancer_id) then
    raise exception 'La comisión no pertenece a este hilo.' using errcode = '23514';
  end if;
  return new;
end;
$function$;

drop trigger if exists before_message_check_commission_pair on public.messages;
create trigger before_message_check_commission_pair
  before insert or update of commission_id, conversation_id, sender_id on public.messages
  for each row execute function public.check_message_commission_pair();

revoke all on function public.check_message_commission_pair() from public;

create or replace function public.create_commission_request(
  p_gig_id bigint,
  p_freelancer_id uuid,
  p_title text,
  p_description text,
  p_budget numeric,
  p_timeline text
)
returns table (commission_id bigint, conversation_id bigint, message_id bigint)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_client_id uuid := auth.uid();
  v_freelancer_id uuid;
  v_base_price numeric;
  v_first_id uuid;
  v_second_id uuid;
  v_commission_id bigint;
  v_conversation_id bigint;
  v_message_id bigint;
  v_message_at timestamptz;
  v_timeline_label text;
begin
  if v_client_id is null or not public.is_account_active() then
    raise exception 'Debes iniciar sesión con una cuenta activa para solicitar una comisión.' using errcode = '42501';
  end if;

  select gig.freelancer_id, gig.price into v_freelancer_id, v_base_price
  from public.gigs as gig
  where gig.id = p_gig_id and gig.status = 'active';

  if v_freelancer_id is null or v_freelancer_id is distinct from p_freelancer_id
     or v_freelancer_id = v_client_id
     or not public.is_catalog_profile_active(v_freelancer_id) then
    raise exception 'El servicio no está disponible para esta solicitud.' using errcode = '22023';
  end if;

  if nullif(trim(p_title), '') is null or nullif(trim(p_description), '') is null
     or p_budget is null or p_budget < greatest(coalesce(v_base_price, 0), 1)
     or p_timeline is null
     or p_timeline not in ('flexible', '1week', '2weeks', '1month', '2months') then
    raise exception 'Los datos de la comisión no son válidos.' using errcode = '22023';
  end if;

  -- El orden de los UUID permite reutilizar el hilo aunque se inviertan los roles.
  v_first_id := least(v_client_id, v_freelancer_id);
  v_second_id := greatest(v_client_id, v_freelancer_id);
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_first_id::text || ':' || v_second_id::text, 0)
  );

  -- El hilo más antiguo actúa como canónico. Los duplicados históricos permanecen.
  select conversation.id into v_conversation_id
  from public.conversations as conversation
  where (conversation.client_id = v_client_id and conversation.freelancer_id = v_freelancer_id)
     or (conversation.client_id = v_freelancer_id and conversation.freelancer_id = v_client_id)
  order by conversation.created_at asc nulls last, conversation.id asc
  limit 1;

  insert into public.commissions (
    gig_id, client_id, freelancer_id, title, description, budget, timeline
  ) values (
    p_gig_id, v_client_id, v_freelancer_id, trim(p_title), trim(p_description), p_budget, p_timeline
  ) returning id into v_commission_id;

  if v_conversation_id is null then
    insert into public.conversations (
      gig_id, commission_id, client_id, freelancer_id, subject
    ) values (
      p_gig_id, v_commission_id, v_client_id, v_freelancer_id, trim(p_title)
    ) returning id into v_conversation_id;
  end if;

  v_timeline_label := case p_timeline
    when '1week' then '1 semana'
    when '2weeks' then '2 semanas'
    when '1month' then '1 mes'
    when '2months' then '2 meses'
    else 'Flexible'
  end;

  insert into public.messages (conversation_id, commission_id, sender_id, body)
  values (
    v_conversation_id,
    v_commission_id,
    v_client_id,
    '💼 Nueva solicitud de comisión: "' || trim(p_title) || '"' || E'\n\n' ||
    'Presupuesto: $' || trim(to_char(p_budget, 'FM999,999,999,990.00')) || ' MXN' || E'\n' ||
    'Plazo: ' || v_timeline_label || E'\n\n' || trim(p_description)
  ) returning id, created_at into v_message_id, v_message_at;

  update public.conversations
  set last_message_at = v_message_at
  where id = v_conversation_id;

  return query select v_commission_id, v_conversation_id, v_message_id;
end;
$function$;

revoke all on function public.create_commission_request(bigint, uuid, text, text, numeric, text) from public;
grant execute on function public.create_commission_request(bigint, uuid, text, text, numeric, text) to authenticated;

-- La inserción directa permitiría esquivar el bloqueo por par de cuentas.
revoke insert on table public.conversations from public, anon, authenticated;
drop policy if exists "participants_insert_conversations" on public.conversations;

notify pgrst, 'reload schema';
commit;
