-- Broadcast privado desde mensajes confirmados. No cambia la configuración global de Realtime.
begin;

alter table public.messages
  add column if not exists delivery_state text not null default 'ready',
  add column if not exists expected_attachments integer not null default 0;

alter table public.messages
  add constraint messages_delivery_state_check
  check (delivery_state in ('pending', 'ready', 'failed')),
  add constraint messages_expected_attachments_check
  check (expected_attachments between 0 and 10);

create index if not exists messages_thread_page_idx
  on public.messages (conversation_id, created_at desc, id desc)
  where delivery_state = 'ready';

create or replace function public.check_ready_message_attachments()
returns trigger language plpgsql security definer set search_path = ''
as $function$
declare v_count bigint;
begin
  if new.delivery_state = 'ready' and new.expected_attachments > 0 then
    select count(*) into v_count from public.message_attachments where message_id = new.id;
    if v_count <> new.expected_attachments then
      raise exception 'Faltan archivos del mensaje.' using errcode = '22023';
    end if;
  end if;
  return new;
end;
$function$;
revoke all on function public.check_ready_message_attachments() from public;
drop trigger if exists check_ready_message_attachments on public.messages;
create trigger check_ready_message_attachments
  before insert or update of delivery_state, expected_attachments on public.messages
  for each row execute function public.check_ready_message_attachments();

-- Un mensaje con archivos se prepara, se sube y se confirma con el mismo ID.
create or replace function public.finalize_message(p_message_id bigint)
returns public.messages
language plpgsql security definer set search_path = ''
as $function$
declare v_message public.messages;
declare v_count bigint;
begin
  select * into v_message from public.messages where id = p_message_id for update;
  if v_message.id is null or v_message.sender_id is distinct from auth.uid()
     or not public.is_account_active() then
    raise exception 'No puedes confirmar este mensaje.' using errcode = '42501';
  end if;
  if v_message.delivery_state = 'ready' then return v_message; end if;
  select count(*) into v_count from public.message_attachments where message_id = p_message_id;
  if v_count <> v_message.expected_attachments then
    raise exception 'Faltan archivos del mensaje.' using errcode = '22023';
  end if;
  update public.messages set delivery_state = 'ready' where id = p_message_id returning * into v_message;
  return v_message;
end;
$function$;
revoke all on function public.finalize_message(bigint) from public;
grant execute on function public.finalize_message(bigint) to authenticated;

create or replace function public.fail_message(p_message_id bigint)
returns void language plpgsql security definer set search_path = ''
as $function$
begin
  update public.messages set delivery_state = 'failed'
  where id = p_message_id and sender_id = auth.uid() and delivery_state = 'pending';
  if not found then
    raise exception 'No puedes marcar este mensaje como fallido.' using errcode = '42501';
  end if;
end;
$function$;
revoke all on function public.fail_message(bigint) from public;
grant execute on function public.fail_message(bigint) to authenticated;

-- Las filas pendientes o fallidas son visibles solo para quien las envió.
drop policy if exists "participants_select_messages" on public.messages;
create policy "participants_select_messages" on public.messages for select to authenticated
using (
  (delivery_state = 'ready' or sender_id = (select auth.uid()))
  and exists (
    select 1 from public.conversations c where c.id = messages.conversation_id
      and (c.client_id = (select auth.uid()) or c.freelancer_id = (select auth.uid()) or public.is_admin())
  )
);

-- Los metadatos pendientes tampoco se exponen al destinatario.
drop policy if exists "participants_select_message_attachments" on public.message_attachments;
create policy "participants_select_message_attachments" on public.message_attachments for select to authenticated
using (exists (
  select 1 from public.messages m join public.conversations c on c.id = m.conversation_id
  where m.id = message_attachments.message_id
    and (m.delivery_state = 'ready' or m.sender_id = (select auth.uid()))
    and (c.client_id = (select auth.uid()) or c.freelancer_id = (select auth.uid()) or public.is_admin())
));

drop policy if exists "senders_insert_message_attachments" on public.message_attachments;
create or replace function public.can_attach_to_message(p_message_id bigint)
returns boolean language sql stable security definer set search_path = ''
as $function$
  select public.is_account_active() and exists (
    select 1 from public.messages m where m.id = p_message_id
      and m.sender_id = auth.uid() and m.delivery_state in ('pending', 'failed')
      and (select count(*) from public.message_attachments a where a.message_id = m.id) < m.expected_attachments
  );
$function$;
revoke all on function public.can_attach_to_message(bigint) from public;
grant execute on function public.can_attach_to_message(bigint) to authenticated;
create policy "senders_insert_message_attachments" on public.message_attachments for insert to authenticated
with check (public.can_attach_to_message(message_id));

create or replace function public.broadcast_ready_message()
returns trigger language plpgsql security definer set search_path = ''
as $function$
declare v_client uuid;
declare v_freelancer uuid;
begin
  if current_setting('app.defer_message_broadcast', true) = 'on' then return new; end if;
  if new.delivery_state <> 'ready' or
     (tg_op = 'UPDATE' and old.delivery_state = 'ready') then return new; end if;
  select client_id, freelancer_id into v_client, v_freelancer
  from public.conversations where id = new.conversation_id;
  perform realtime.send(
    jsonb_build_object('conversation_id', new.conversation_id, 'message_id', new.id),
    'message_ready', 'conversation:' || new.conversation_id, true
  );
  perform realtime.send(
    jsonb_build_object('conversation_id', new.conversation_id, 'message_id', new.id),
    'message_ready', 'inbox:' || v_client, true
  );
  if v_freelancer <> v_client then
    perform realtime.send(
      jsonb_build_object('conversation_id', new.conversation_id, 'message_id', new.id),
      'message_ready', 'inbox:' || v_freelancer, true
    );
  end if;
  update public.conversations
  set last_message_at = greatest(coalesce(last_message_at, new.created_at), new.created_at)
  where id = new.conversation_id;
  return new;
end;
$function$;
revoke all on function public.broadcast_ready_message() from public;
drop trigger if exists broadcast_ready_message on public.messages;
create trigger broadcast_ready_message after insert or update of delivery_state on public.messages
for each row execute function public.broadcast_ready_message();

-- Envuelve el RPC de comisiones existente para aplazar el evento si trae archivos.
create or replace function public.create_commission_request(
  p_gig_id bigint, p_freelancer_id uuid, p_title text, p_description text,
  p_budget numeric, p_timeline text, p_attachment_count integer
)
returns table (commission_id bigint, conversation_id bigint, message_id bigint)
language plpgsql security definer set search_path = ''
as $function$
declare v_request record;
begin
  if p_attachment_count < 0 or p_attachment_count > 10 then
    raise exception 'Cantidad de archivos no válida.' using errcode = '22023';
  end if;
  if p_attachment_count > 0 then
    perform pg_catalog.set_config('app.defer_message_broadcast', 'on', true);
  end if;
  select * into v_request from public.create_commission_request(
    p_gig_id, p_freelancer_id, p_title, p_description, p_budget, p_timeline
  );
  if p_attachment_count > 0 then
    perform pg_catalog.set_config('app.defer_message_broadcast', 'off', true);
    update public.messages set delivery_state = 'pending', expected_attachments = p_attachment_count
    where id = v_request.message_id;
    update public.conversations c set last_message_at = coalesce(
      (select max(m.created_at) from public.messages m
       where m.conversation_id = c.id and m.delivery_state = 'ready'), c.created_at)
    where c.id = v_request.conversation_id;
  end if;
  return query select v_request.commission_id, v_request.conversation_id, v_request.message_id;
end;
$function$;
revoke all on function public.create_commission_request(bigint, uuid, text, text, numeric, text, integer) from public;
grant execute on function public.create_commission_request(bigint, uuid, text, text, numeric, text, integer) to authenticated;

-- SELECT autoriza recepción; no se concede INSERT para publicar desde el navegador.
create or replace function public.can_receive_messaging_topic(p_topic text)
returns boolean language plpgsql stable security definer set search_path = ''
as $function$
declare v_id bigint;
begin
  if auth.uid() is null then return false; end if;
  if p_topic = 'inbox:' || auth.uid() then return true; end if;
  if p_topic !~ '^conversation:[0-9]+$' then return false; end if;
  v_id := split_part(p_topic, ':', 2)::bigint;
  return exists (
    select 1 from public.conversations c where c.id = v_id
      and (c.client_id = auth.uid() or c.freelancer_id = auth.uid())
  );
exception when numeric_value_out_of_range then return false;
end;
$function$;
revoke all on function public.can_receive_messaging_topic(text) from public;
grant execute on function public.can_receive_messaging_topic(text) to authenticated;
do $guard$
begin
  if exists (
    select 1 from pg_catalog.pg_policies
    where schemaname = 'realtime' and tablename = 'messages'
      and cmd in ('SELECT', 'ALL')
      and policyname <> 'messaging_members_receive_broadcast'
  ) then
    raise exception 'Revisa las políticas SELECT existentes en realtime.messages: podrían permitir escuchar canales ajenos.';
  end if;
end;
$guard$;
drop policy if exists "messaging_members_receive_broadcast" on realtime.messages;
create policy "messaging_members_receive_broadcast" on realtime.messages
for select to authenticated using (public.can_receive_messaging_topic(realtime.topic()));

-- Un resumen por par; incluye hilos duplicados históricos sin mover sus filas.
create or replace function public.get_messaging_inbox(p_conversation_id bigint default null)
returns table (
  conversation_id bigint, conversation_ids bigint[], client_id uuid, freelancer_id uuid,
  subject text, gig_id bigint, commission_id bigint, created_at timestamptz,
  last_message_id bigint, last_message_body text, last_message_sender_id uuid,
  last_message_at timestamptz, last_message_has_attachment boolean, unread_count bigint,
  client_name text, client_avatar text, freelancer_name text, freelancer_avatar text,
  commissions jsonb
)
language sql stable security definer set search_path = ''
as $function$
  with grouped as (
    select
      (array_agg(c.id order by c.created_at, c.id))[1] as canonical_id,
      array_agg(c.id order by c.created_at, c.id) as ids
    from public.conversations c
    where auth.uid() in (c.client_id, c.freelancer_id)
    group by least(c.client_id, c.freelancer_id), greatest(c.client_id, c.freelancer_id)
  )
  select canonical.id, g.ids, canonical.client_id, canonical.freelancer_id,
    canonical.subject, canonical.gig_id, canonical.commission_id, canonical.created_at,
    recent.id, recent.body, recent.sender_id, recent.created_at,
    coalesce(recent.has_attachment, false),
    (select count(*) from public.messages m
       join public.conversations source on source.id = m.conversation_id
       left join public.conversation_reads r on r.conversation_id = source.id and r.user_id = auth.uid()
      where m.conversation_id = any(g.ids) and m.delivery_state = 'ready'
        and m.sender_id <> auth.uid()
        and m.created_at > coalesce(r.last_read_at, source.created_at)),
    client.full_name, client.avatar_url, freelancer.full_name, freelancer.avatar_url,
    coalesce((select jsonb_agg(jsonb_build_object(
      'id', commission.id, 'clientId', commission.client_id,
      'freelancerId', commission.freelancer_id, 'gigId', commission.gig_id,
      'title', commission.title, 'status', commission.status,
      'hasReview', exists(select 1 from public.reviews review where review.commission_id = commission.id)
    ) order by commission.created_at, commission.id)
    from public.commissions commission
    where least(commission.client_id, commission.freelancer_id) = least(canonical.client_id, canonical.freelancer_id)
      and greatest(commission.client_id, commission.freelancer_id) = greatest(canonical.client_id, canonical.freelancer_id)), '[]'::jsonb)
  from grouped g
  join public.conversations canonical on canonical.id = g.canonical_id
  left join public.profiles client on client.id = canonical.client_id
  left join public.profiles freelancer on freelancer.id = canonical.freelancer_id
  left join lateral (
    select m.id, m.body, m.sender_id, m.created_at,
      exists(select 1 from public.message_attachments a where a.message_id = m.id) has_attachment
    from public.messages m
    where m.conversation_id = any(g.ids) and m.delivery_state = 'ready'
    order by m.created_at desc, m.id desc limit 1
  ) recent on true
  where p_conversation_id is null or p_conversation_id = any(g.ids)
  order by recent.created_at desc nulls last, canonical.created_at desc;
$function$;
revoke all on function public.get_messaging_inbox(bigint) from public;
grant execute on function public.get_messaging_inbox(bigint) to authenticated;

-- Página estable de 30 mensajes y sincronización posterior al cursor más reciente.
create or replace function public.get_thread_messages(
  p_conversation_id bigint, p_cursor_at timestamptz default null,
  p_cursor_id bigint default null, p_direction text default 'older', p_limit integer default 30
)
returns table (
  id bigint, conversation_id bigint, commission_id bigint, sender_id uuid,
  body text, created_at timestamptz, delivery_state text,
  expected_attachments integer, files text[]
)
language plpgsql stable security definer set search_path = ''
as $function$
declare v_peer uuid;
begin
  if p_limit is null or p_limit < 1 or p_limit > 100
     or p_direction is null or p_direction not in ('older', 'newer') then
    raise exception 'Parámetros de página no válidos.' using errcode = '22023';
  end if;
  select case when c.client_id = auth.uid() then c.freelancer_id else c.client_id end
    into v_peer from public.conversations c
    where c.id = p_conversation_id and auth.uid() in (c.client_id, c.freelancer_id);
  if v_peer is null then
    raise exception 'No perteneces a esta conversación.' using errcode = '42501';
  end if;
  return query
  select m.id, m.conversation_id,
    coalesce(m.commission_id, case
      when m.body like '💼 Nueva solicitud de comisión:%'
       and m.id = (select first_message.id from public.messages first_message
         where first_message.conversation_id = c.id
         order by first_message.created_at, first_message.id limit 1)
      then c.commission_id else null end),
    m.sender_id,
    m.body, m.created_at, m.delivery_state, m.expected_attachments,
    coalesce((select array_agg(a.file_url::text order by a.file_url::text)
      from public.message_attachments a where a.message_id = m.id), array[]::text[])
  from public.messages m
  join public.conversations c on c.id = m.conversation_id
  where ((c.client_id = auth.uid() and c.freelancer_id = v_peer)
      or (c.freelancer_id = auth.uid() and c.client_id = v_peer))
    and (m.delivery_state = 'ready' or m.sender_id = auth.uid())
    and (p_cursor_at is null or
      (p_direction = 'older' and (m.created_at, m.id) < (p_cursor_at, p_cursor_id)) or
      (p_direction = 'newer' and (m.created_at, m.id) > (p_cursor_at, p_cursor_id)))
  order by
    case when p_direction = 'older' then m.created_at end desc,
    case when p_direction = 'older' then m.id end desc,
    case when p_direction = 'newer' then m.created_at end asc,
    case when p_direction = 'newer' then m.id end asc
  limit p_limit;
end;
$function$;
revoke all on function public.get_thread_messages(bigint, timestamptz, bigint, text, integer) from public;
grant execute on function public.get_thread_messages(bigint, timestamptz, bigint, text, integer) to authenticated;

create or replace function public.mark_thread_read(p_conversation_ids bigint[], p_read_at timestamptz)
returns void language plpgsql security definer set search_path = ''
as $function$
begin
  if auth.uid() is null or p_read_at is null then
    raise exception 'Debes iniciar sesión para marcar mensajes como leídos.' using errcode = '42501';
  end if;
  insert into public.conversation_reads (conversation_id, user_id, last_read_at)
  select c.id, auth.uid(), p_read_at from public.conversations c
  where c.id = any(p_conversation_ids) and auth.uid() in (c.client_id, c.freelancer_id)
  on conflict (conversation_id, user_id) do update
    set last_read_at = greatest(public.conversation_reads.last_read_at, excluded.last_read_at);
end;
$function$;
revoke all on function public.mark_thread_read(bigint[], timestamptz) from public;
grant execute on function public.mark_thread_read(bigint[], timestamptz) to authenticated;

notify pgrst, 'reload schema';
commit;
