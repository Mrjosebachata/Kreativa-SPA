import { supabase } from '../supabaseClient';
import { uploadFile, removePublicFiles } from './storage';
import { fetchInboxSummaries, mapThreadMessage } from './messagingRealtime';
import { subscribePrivateBroadcast } from './privateBroadcast';

export async function fetchConversations(_userId, conversationId = null) {
  if (!supabase) {
    const { conversations } = await import('../../src/data/mockData.js');
    return conversations;
  }
  return fetchInboxSummaries(supabase, conversationId);
}

export async function fetchMessagesPage(conversation, cursor = null, direction = 'older', limit = 30) {
  if (!supabase) return { messages: conversation.messages ?? [], hasMore: false };
  const { data, error } = await supabase.rpc('get_thread_messages', {
    p_conversation_id: conversation.id,
    p_cursor_at: cursor?.timestamp ?? null,
    p_cursor_id: cursor?.id ?? null,
    p_direction: direction,
    p_limit: limit,
  });
  if (error) throw error;
  return { messages: (data ?? []).map((row) => mapThreadMessage(row, conversation)),
    hasMore: (data ?? []).length === limit };
}

export async function fetchMessageById(conversation, messageId) {
  const { data: row, error } = await supabase.from('messages')
    .select('id, conversation_id, commission_id, sender_id, body, created_at, delivery_state, expected_attachments')
    .eq('id', messageId).in('conversation_id', conversation.conversationIds ?? [conversation.id])
    .eq('delivery_state', 'ready').maybeSingle();
  if (error) throw error;
  if (!row) return null;
  const { data, error: filesError } = await supabase.from('message_attachments')
    .select('file_url').eq('message_id', row.id);
  if (filesError) throw filesError;
  return mapThreadMessage({ ...row, files: (data ?? []).map((item) => item.file_url) }, conversation);
}

async function uploadMessageFiles(message, files) {
  const results = await Promise.allSettled(files.map((file) => uploadFile('message-attachments', file)));
  const urls = results.filter((item) => item.status === 'fulfilled').map((item) => item.value);
  const failed = results.find((item) => item.status === 'rejected');
  if (failed) {
    await removePublicFiles('message-attachments', urls).catch(console.error);
    throw failed.reason;
  }
  const { error } = await supabase.from('message_attachments').insert(urls.map((url, index) => ({
    message_id: message.id,
    file_url: url,
    file_type: files[index].type?.startsWith('image/') ? 'image' : 'file',
    file_name: files[index].name,
  })));
  if (error) {
    await removePublicFiles('message-attachments', urls).catch(console.error);
    throw error;
  }
  return urls;
}

async function finalizeMessage(messageId) {
  const { error } = await supabase.rpc('finalize_message', { p_message_id: messageId });
  if (error) throw error;
}

export async function sendMessage({ conversationId, senderId, text, files = [] }) {
  if (!supabase) throw new Error('Supabase no está conectado. No se pueden enviar mensajes en modo mock.');
  if (!text.trim() && !files.length) throw new Error('Escribe un mensaje o adjunta un archivo.');
  const { data: message, error: messageError } = await supabase
    .from('messages')
    .insert({ conversation_id: conversationId, sender_id: senderId, body: text,
      delivery_state: files.length ? 'pending' : 'ready', expected_attachments: files.length })
    .select()
    .single();

  if (messageError) throw messageError;

  if (!files.length) return { ...message, files: [] };
  let uploadedUrls = [];
  try {
    uploadedUrls = await uploadMessageFiles(message, files);
    await finalizeMessage(message.id);
    return { ...message, delivery_state: 'ready', files: uploadedUrls };
  } catch (cause) {
    // Si la respuesta del RPC se perdió después del COMMIT, el mensaje ya está listo.
    const { data: current } = await supabase.from('messages')
      .select('id, conversation_id, commission_id, sender_id, body, created_at, delivery_state, expected_attachments')
      .eq('id', message.id).maybeSingle();
    if (current?.delivery_state === 'ready') return { ...current, files: uploadedUrls };
    try {
      const { error: failError } = await supabase.rpc('fail_message', { p_message_id: message.id });
      if (failError) console.error('No se pudo registrar el fallo del adjunto:', failError);
    } catch (failError) { console.error('No se pudo registrar el fallo del adjunto:', failError); }
    const error = new Error(cause?.message ?? 'No se pudieron subir los archivos.');
    error.failedMessage = { ...message, delivery_state: 'failed' };
    throw error;
  }
}

export async function retryMessage(messageId, files) {
  const { data: message, error } = await supabase.from('messages')
    .select('id, conversation_id, commission_id, sender_id, body, created_at, delivery_state, expected_attachments')
    .eq('id', messageId).single();
  if (error) throw error;
  const { data: attachments, error: filesError } = await supabase.from('message_attachments')
    .select('file_url, file_name').eq('message_id', messageId);
  if (filesError) throw filesError;
  let urls = (attachments ?? []).map((item) => item.file_url);
  if (message.delivery_state === 'ready') return { ...message, files: urls };
  if (message.commission_id && urls.length === 0) {
    const { data: commissionFiles, error: commissionError } = await supabase
      .from('commission_attachments').select('file_url, file_name')
      .eq('commission_id', message.commission_id);
    if (commissionError) throw commissionError;
    let source = commissionFiles ?? [];
    if (source.length === 0) {
      if (files.length !== message.expected_attachments) {
        throw new Error(`Selecciona de nuevo los ${message.expected_attachments} archivos.`);
      }
      const results = await Promise.allSettled(files.map((file) => uploadFile('commission-attachments', file)));
      const uploaded = results.filter((item) => item.status === 'fulfilled').map((item) => item.value);
      const failed = results.find((item) => item.status === 'rejected');
      if (failed) {
        await removePublicFiles('commission-attachments', uploaded).catch(console.error);
        throw failed.reason;
      }
      source = uploaded.map((url, index) => ({ file_url: url, file_name: files[index].name }));
      const { error: saveError } = await supabase.from('commission_attachments').insert(
        source.map((item) => ({ commission_id: message.commission_id, ...item })));
      if (saveError) {
        await removePublicFiles('commission-attachments', uploaded).catch(console.error);
        throw saveError;
      }
    }
    if (source.length !== message.expected_attachments) {
      throw new Error('Los adjuntos de la solicitud están incompletos.');
    }
    const { error: messageFilesError } = await supabase.from('message_attachments').insert(
      source.map((item) => ({ message_id: messageId, file_url: item.file_url,
        file_name: item.file_name, file_type: 'file' })));
    if (messageFilesError) throw messageFilesError;
    urls = source.map((item) => item.file_url);
  } else if (urls.length === 0) {
    if (files.length !== message.expected_attachments) {
      throw new Error(`Selecciona de nuevo los ${message.expected_attachments} archivos.`);
    }
    urls = await uploadMessageFiles(message, files);
  } else if (urls.length !== message.expected_attachments) {
    throw new Error('Los adjuntos están incompletos. Solicita asistencia para reintentar.');
  }
  await finalizeMessage(messageId);
  return { ...message, delivery_state: 'ready', files: urls };
}

export async function markConversationRead(conversationIds, _userId, readAt = new Date().toISOString()) {
  if (!supabase) return;
  const ids = Array.isArray(conversationIds) ? conversationIds : [conversationIds];
  const { error } = await supabase.rpc('mark_thread_read', {
    p_conversation_ids: ids, p_read_at: readAt,
  });
  if (error) throw error;
}

export function subscribeToMessages(conversationId, onNewMessage, onSubscribed) {
  return subscribePrivateBroadcast(`conversation:${conversationId}`, onNewMessage, onSubscribed);
}

export function subscribeToInbox(userId, onNewMessage, onSubscribed) {
  return subscribePrivateBroadcast(`inbox:${userId}`, onNewMessage, onSubscribed);
}
