-- Ejecutar solo tras volver a la versión anterior de la SPA y respaldar la base.
-- Conserva columnas y mensajes fallidos/pendientes para no perder datos.
begin;

drop trigger if exists broadcast_ready_message on public.messages;
drop function if exists public.broadcast_ready_message();
drop trigger if exists check_ready_message_attachments on public.messages;
drop function if exists public.check_ready_message_attachments();

drop policy if exists "messaging_members_receive_broadcast" on realtime.messages;
drop function if exists public.can_receive_messaging_topic(text);

drop function if exists public.get_messaging_inbox(bigint);
drop function if exists public.get_thread_messages(bigint, timestamptz, bigint, text, integer);
drop function if exists public.mark_thread_read(bigint[], timestamptz);
drop function if exists public.finalize_message(bigint);
drop function if exists public.fail_message(bigint);
drop function if exists public.create_commission_request(bigint, uuid, text, text, numeric, text, integer);

-- La SPA anterior no entiende el estado de envío: conserva esas filas ocultas.
drop policy if exists "participants_select_messages" on public.messages;
create policy "participants_select_messages" on public.messages for select to authenticated
using (delivery_state = 'ready' and exists (
  select 1 from public.conversations c where c.id = messages.conversation_id
    and (c.client_id = (select auth.uid()) or c.freelancer_id = (select auth.uid()) or public.is_admin())
));

drop policy if exists "participants_select_message_attachments" on public.message_attachments;
create policy "participants_select_message_attachments" on public.message_attachments for select to authenticated
using (exists (
  select 1 from public.messages m join public.conversations c on c.id = m.conversation_id
  where m.id = message_attachments.message_id and m.delivery_state = 'ready'
    and (c.client_id = (select auth.uid()) or c.freelancer_id = (select auth.uid()) or public.is_admin())
));

drop policy if exists "senders_insert_message_attachments" on public.message_attachments;
drop function if exists public.can_attach_to_message(bigint);
create policy "senders_insert_message_attachments" on public.message_attachments for insert to authenticated
with check (public.is_account_active() and exists (
  select 1 from public.messages m where m.id = message_attachments.message_id
    and m.sender_id = (select auth.uid())
));

notify pgrst, 'reload schema';
commit;
