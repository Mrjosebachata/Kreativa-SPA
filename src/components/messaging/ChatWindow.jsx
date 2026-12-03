import { useState, useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble';
import MessageInput from './MessageInput';
import * as commercialMessaging from '../../../lib/api/messaging';
import { mapThreadMessage, mergeMessagesById } from '../../../lib/api/messagingRealtime';
import { useAuth } from '../../../lib/auth/AuthContext';
import AccountStatusBanner from '../moderation/AccountStatusBanner';

function ChatWindow({
  conversation,
  currentUserId,
  onBack,
  onMessageSent,
  messagingApi = commercialMessaging,
  variant = 'marketplace',
}) {
  const { isAccountActive } = useAuth();
  const mapMessage = messagingApi.mapMessage ?? mapThreadMessage;
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasOlder, setHasOlder] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const messagesEndRef = useRef(null);
  const lastRenderedNewestRef = useRef(null);
  const oldestRef = useRef(null);
  const newestRef = useRef(null);
  const unreadyIdsRef = useRef(new Set());
  const pendingFilesRef = useRef(new Map());
  const retryInputRef = useRef(null);
  const retryIdRef = useRef(null);

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};
    setMessages([]);
    lastRenderedNewestRef.current = null;
    setLoadError(null);
    oldestRef.current = null;
    newestRef.current = null;
    unreadyIdsRef.current.clear();
    pendingFilesRef.current.clear();

    const accept = (rows) => {
      if (!active || !rows.length) return;
      setMessages((current) => mergeMessagesById(current, rows));
      for (const row of rows) {
        if (row.deliveryState === 'ready') unreadyIdsRef.current.delete(row.id);
        else unreadyIdsRef.current.add(row.id);
      }
      const ordered = rows.filter((row) => row.deliveryState === 'ready').sort((a, b) =>
        new Date(a.timestamp) - new Date(b.timestamp) || Number(a.id) - Number(b.id));
      const newest = ordered.at(-1);
      if (newest && (!newestRef.current || new Date(newest.timestamp) > new Date(newestRef.current.timestamp) ||
          (newest.timestamp === newestRef.current.timestamp && Number(newest.id) > Number(newestRef.current.id)))) {
        newestRef.current = { id: newest.id, timestamp: newest.timestamp };
      }
    };
    const syncMissing = async () => {
      for (const id of [...unreadyIdsRef.current]) {
        const ready = await messagingApi.fetchMessageById(conversation, id);
        if (ready && active) accept([ready]);
      }
      let cursor = newestRef.current;
      while (active) {
        const page = await messagingApi.fetchMessagesPage(conversation, cursor, 'newer', 100);
        if (!active || !page.messages.length) break;
        accept(page.messages);
        const latest = page.messages.at(-1);
        cursor = { id: latest.id, timestamp: latest.timestamp };
        if (!page.hasMore) break;
      }
      if (active && newestRef.current) {
        await messagingApi.markConversationRead(conversation.conversationIds ?? conversation.id, currentUserId,
          newestRef.current.timestamp);
        onMessageSent?.(conversation.id);
      }
    };
    const open = async () => {
      try {
        const page = await messagingApi.fetchMessagesPage(conversation);
        if (!active) return;
        const ascending = [...page.messages].reverse();
        setMessages(ascending);
        setHasOlder(page.hasMore);
        for (const row of ascending) {
          if (row.deliveryState !== 'ready') unreadyIdsRef.current.add(row.id);
        }
        if (ascending.length) {
          oldestRef.current = { id: ascending[0].id, timestamp: ascending[0].timestamp };
          const latestReady = ascending.filter((item) => item.deliveryState === 'ready').at(-1);
          newestRef.current = latestReady ? { id: latestReady.id, timestamp: latestReady.timestamp } : null;
          // La lectura del historial no depende de que conecte el canal de Realtime.
          if (latestReady) {
            void messagingApi.markConversationRead(conversation.conversationIds ?? conversation.id, currentUserId,
              latestReady.timestamp).then(() => {
              if (active) onMessageSent?.(conversation.id);
            }).catch((error) => {
              if (active) console.error('Error al marcar el historial como leído:', error);
            });
          }
        }
        // Se sincroniza al recibir SUBSCRIBED: cubre la brecha entre SELECT y JOIN.
        unsubscribe = messagingApi.subscribeToMessages(conversation.id, async ({ message_id: messageId }) => {
          try {
            const message = await messagingApi.fetchMessageById(conversation, messageId);
            if (message && active) {
              accept([message]);
              if (message.senderId !== currentUserId) {
                await messagingApi.markConversationRead(conversation.conversationIds ?? conversation.id, currentUserId,
                  message.timestamp);
                onMessageSent?.(conversation.id);
              }
            }
          } catch (error) { if (active) console.error('Error al recibir mensaje:', error); }
        }, () => { void syncMissing().catch((error) => { if (active) setLoadError(error.message); }); });
      } catch (error) { if (active) setLoadError(error.message); }
    };
    void open();
    return () => { active = false; unsubscribe(); };
  }, [conversation.id, currentUserId, messagingApi]);

  useEffect(() => {
    const newestId = messages.at(-1)?.id;
    if (newestId && newestId !== lastRenderedNewestRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      lastRenderedNewestRef.current = newestId;
    }
  }, [messages]);

  useEffect(() => {
    setMessages((current) => current.map((message) => {
      if (!message.commissionId) return message;
      const status = conversation.commissions?.find((item) => item.id === message.commissionId)?.status ?? null;
      return status === message.commissionStatus ? message : { ...message, commissionStatus: status };
    }));
  }, [conversation.commissions]);

  const loadOlder = async () => {
    if (!oldestRef.current || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const page = await messagingApi.fetchMessagesPage(conversation, oldestRef.current);
      const rows = [...page.messages].reverse();
      if (rows.length) {
        oldestRef.current = { id: rows[0].id, timestamp: rows[0].timestamp };
        for (const row of rows) if (row.deliveryState !== 'ready') unreadyIdsRef.current.add(row.id);
        setMessages((current) => mergeMessagesById(current, rows));
      }
      setHasOlder(page.hasMore);
    } catch (error) { setLoadError(error.message); }
    finally { setLoadingOlder(false); }
  };

  /**
   * handleSendMessage — Envía un mensaje real a Supabase.
   *
   * @param {string} text
   * @param {File[]} files - Archivos reales (vienen de MessageInput)
   */
  const handleSendMessage = async (text, files) => {
    setIsLoading(true);

    try {
      const saved = await messagingApi.sendMessage({
        conversationId: conversation.id,
        senderId: currentUserId,
        text,
        files,
      });

      setMessages((prev) => mergeMessagesById(prev, [mapMessage(saved, conversation)]));
      unreadyIdsRef.current.delete(saved.id);
      onMessageSent?.(conversation.id);
      return true;
    } catch (error) {
      console.error('Error al enviar mensaje:', error);
      if (error.failedMessage) {
        pendingFilesRef.current.set(error.failedMessage.id, files);
        unreadyIdsRef.current.add(error.failedMessage.id);
        setMessages((prev) => mergeMessagesById(prev,
          [mapMessage(error.failedMessage, conversation)]));
        return true;
      } else {
        alert('No se pudo enviar el mensaje. Revisa tu conexión e intenta de nuevo.');
        return false;
      }
    } finally {
      setIsLoading(false);
    }
  };

  const retry = async (messageId, files, chooseFilesIfNeeded = false) => {
    setIsLoading(true);
    try {
      const saved = await messagingApi.retryMessage(messageId, files);
      setMessages((prev) => mergeMessagesById(prev, [mapMessage(saved, conversation)]));
      unreadyIdsRef.current.delete(saved.id);
      pendingFilesRef.current.delete(messageId);
      onMessageSent?.(conversation.id);
    } catch (error) {
      if (chooseFilesIfNeeded && error.message.startsWith('Selecciona de nuevo')) {
        retryIdRef.current = messageId;
        retryInputRef.current?.click();
      } else setLoadError(error.message);
    }
    finally { setIsLoading(false); }
  };

  const handleRetry = (message) => {
    const retained = pendingFilesRef.current.get(message.id);
    if (retained) { void retry(message.id, retained); return; }
    void retry(message.id, [], true);
  };

  const otherUser =
    currentUserId === conversation.clientId
      ? { name: conversation.freelancerName, avatar: conversation.freelancerAvatar }
      : { name: conversation.clientName, avatar: conversation.clientAvatar };
  return (
    <div className="h-screen flex flex-col bg-cream-100">
      <div className="flex items-center justify-between px-4 py-4 border-b border-gold/40 bg-cream-50">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 text-gold hover:bg-gold/10 rounded-lg transition-colors"
            aria-label="Volver a bandeja"
          >
            <svg className="w-5 h-5 text-warm-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <img src={otherUser.avatar} alt={otherUser.name} className="w-10 h-10 rounded-full object-cover" />
          <div className="min-w-0">
            <h3 className="font-semibold text-warm-900 truncate">{otherUser.name}</h3>
            <p className="text-xs text-warm-500">{variant === 'unid' ? 'Conversación institucional' : 'Conversación sobre comisión'}</p>
          </div>
        </div>
      </div>

      <AccountStatusBanner compact />

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {hasOlder && (
          <button type="button" onClick={loadOlder} disabled={loadingOlder}
            className="block mx-auto text-sm text-gold underline disabled:opacity-50">
            {loadingOlder ? 'Cargando…' : 'Ver mensajes anteriores'}
          </button>
        )}
        {loadError && <p role="alert" className="text-sm text-red-700">{loadError}</p>}
        <div className="flex justify-center my-4">
          <span className="text-xs bg-gold/10 text-gold px-3 py-1 rounded-full">
            Conversación iniciada el {new Date(conversation.lastMessage).toLocaleDateString('es-MX')}
          </span>
        </div>

        {messages.map((msg) => (
          <MessageBubble
            key={msg.id}
            message={msg}
            isOwn={msg.senderId === currentUserId}
            currentUserId={currentUserId}
            onRetry={variant !== 'unid' && isAccountActive && msg.deliveryState !== 'ready'
              ? () => handleRetry(msg) : undefined}
          />
        ))}

        <div ref={messagesEndRef} />
      </div>

      {isAccountActive ? (
        <MessageInput onSendMessage={handleSendMessage} isLoading={isLoading}
          allowAttachments={variant !== 'unid'} />
      ) : (
        <div className="border-t border-gold/40 bg-cream-100 px-4 py-4 text-center text-sm text-warm-600">
          El envío de mensajes está deshabilitado mientras tu cuenta no esté activa.
        </div>
      )}
      {variant !== 'unid' && <input ref={retryInputRef} type="file" multiple className="hidden" aria-label="Volver a seleccionar adjuntos"
        onChange={(event) => {
          const files = [...event.target.files];
          const id = retryIdRef.current;
          event.target.value = '';
          if (id) void retry(id, files);
        }} />}
    </div>
  );
}

export default ChatWindow;
