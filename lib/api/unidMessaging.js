import { supabase } from '../supabaseClient';
import { subscribePrivateBroadcast } from './privateBroadcast';

function requireClient() {
  if (!supabase) throw new Error('La mensajería UNID requiere un Supabase de prueba conectado.');
  return supabase;
}

export async function canUseUnidMessaging() {
  if (!supabase) return false;
  const { data, error } = await supabase.rpc('can_use_unid_direct');
  if (error) throw error;
  return data === true;
}

export async function canStartUnidMessage(otherUserId) {
  if (!supabase || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(otherUserId ?? '')) return false;
  const { data, error } = await supabase.rpc('can_start_unid_direct', { p_other_user_id: otherUserId });
  if (error) throw error;
  return data === true;
}

export async function listUnidContacts(search = '') {
  const { data, error } = await requireClient().rpc('get_unid_direct_contacts', { p_search: search });
  if (error) throw error;
  return data ?? [];
}

export async function openUnidMessage(otherUserId) {
  const { data, error } = await requireClient().rpc('open_unid_direct', { p_other_user_id: otherUserId });
  if (error) throw error;
  return data;
}

export function mapUnidConversation(row) {
  return {
    id: row.conversation_id,
    conversationIds: [row.conversation_id],
    clientId: row.member_a,
    freelancerId: row.member_b,
    clientName: row.member_a_name ?? '',
    freelancerName: row.member_b_name ?? '',
    clientAvatar: row.member_a_avatar ?? '',
    freelancerAvatar: row.member_b_avatar ?? '',
    subject: 'Mensaje directo',
    commissions: [],
    lastMessage: row.last_message_at ?? row.created_at,
    lastPreview: row.last_message_id ? {
      id: row.last_message_id, senderId: row.last_message_sender_id,
      text: row.last_message_body,
    } : null,
    unreadCount: Number(row.unread_count ?? 0),
  };
}

export async function fetchUnidInbox(conversationId = null) {
  const { data, error } = await requireClient().rpc('get_unid_direct_inbox', {
    p_conversation_id: conversationId,
  });
  if (error) throw error;
  return (data ?? []).map(mapUnidConversation);
}

export function mapMessage(row, conversation) {
  const isFirst = row.sender_id === conversation.clientId;
  return {
    id: row.id, conversationId: row.conversation_id, senderId: row.sender_id,
    senderName: isFirst ? conversation.clientName : conversation.freelancerName,
    senderAvatar: isFirst ? conversation.clientAvatar : conversation.freelancerAvatar,
    text: row.body, timestamp: row.created_at, deliveryState: 'ready', files: [],
    commissionId: null,
  };
}

export async function fetchMessagesPage(conversation, cursor = null, direction = 'older', limit = 30) {
  const { data, error } = await requireClient().rpc('get_unid_direct_messages', {
    p_conversation_id: conversation.id, p_cursor_at: cursor?.timestamp ?? null,
    p_cursor_id: cursor?.id ?? null, p_direction: direction, p_limit: limit,
  });
  if (error) throw error;
  return { messages: (data ?? []).map((row) => mapMessage(row, conversation)), hasMore: (data ?? []).length === limit };
}

export async function fetchMessageById(conversation, messageId) {
  const { data, error } = await requireClient().from('unid_direct_messages')
    .select('id, conversation_id, sender_id, body, created_at')
    .eq('conversation_id', conversation.id).eq('id', messageId).maybeSingle();
  if (error) throw error;
  return data ? mapMessage(data, conversation) : null;
}

export async function sendMessage({ conversationId, text, files = [] }) {
  if (files.length) throw new Error('Los adjuntos aún no están disponibles en mensajes UNID.');
  const { data: id, error } = await requireClient().rpc('send_unid_direct', {
    p_conversation_id: conversationId, p_body: text,
  });
  if (error) throw error;
  const { data, error: readError } = await supabase.from('unid_direct_messages')
    .select('id, conversation_id, sender_id, body, created_at')
    .eq('conversation_id', conversationId).eq('id', id).single();
  if (readError) throw readError;
  return { ...data, delivery_state: 'ready', files: [] };
}

export async function markConversationRead(conversationId, _userId, readAt = new Date().toISOString()) {
  const id = Array.isArray(conversationId) ? conversationId[0] : conversationId;
  const { error } = await requireClient().rpc('mark_unid_direct_read', {
    p_conversation_id: id, p_read_at: readAt,
  });
  if (error) throw error;
}

export function subscribeToMessages(conversationId, onMessage, onSubscribed) {
  return subscribePrivateBroadcast(`unid:conversation:${conversationId}`, onMessage, onSubscribed);
}

export function subscribeToInbox(userId, onMessage, onSubscribed) {
  return subscribePrivateBroadcast(`unid:inbox:${userId}`, onMessage, onSubscribed);
}
