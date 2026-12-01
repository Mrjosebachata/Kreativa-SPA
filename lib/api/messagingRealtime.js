// Resúmenes y páginas provienen de Postgres. Broadcast solo comunica IDs.
export function mergeMessagesById(current, incoming) {
  const rows = new Map(current.map((row) => [String(row.id), row]));
  for (const row of incoming) {
    const previous = rows.get(String(row.id));
    if (previous?.deliveryState === 'ready' && row.deliveryState !== 'ready') continue;
    rows.set(String(row.id), { ...previous, ...row });
  }
  return [...rows.values()].sort((a, b) =>
    new Date(a.timestamp) - new Date(b.timestamp) || Number(a.id) - Number(b.id));
}

export function mapInboxSummary(row) {
  const commissions = row.commissions ?? [];
  const latest = commissions.at(-1) ?? null;
  return {
    id: row.conversation_id,
    conversationIds: row.conversation_ids,
    clientId: row.client_id,
    freelancerId: row.freelancer_id,
    clientName: row.client_name ?? '',
    clientAvatar: row.client_avatar ?? '',
    freelancerName: row.freelancer_name ?? '',
    freelancerAvatar: row.freelancer_avatar ?? '',
    subject: commissions.length > 1 ? `${commissions.length} solicitudes de comisión` : row.subject,
    gigId: latest?.gigId ?? row.gig_id,
    commissionId: latest?.id ?? row.commission_id,
    commissionStatus: latest?.status ?? null,
    hasReview: latest?.hasReview ?? false,
    commissions,
    lastMessage: row.last_message_at ?? row.created_at,
    lastPreview: row.last_message_id ? {
      id: row.last_message_id,
      senderId: row.last_message_sender_id,
      text: row.last_message_body,
      hasAttachment: row.last_message_has_attachment,
    } : null,
    unreadCount: Number(row.unread_count ?? 0),
  };
}

export async function fetchInboxSummaries(client, conversationId = null) {
  const { data, error } = await client.rpc('get_messaging_inbox', {
    p_conversation_id: conversationId,
  });
  if (error) throw error;
  return (data ?? []).map(mapInboxSummary);
}

export function mapThreadMessage(row, conversation) {
  const isClient = row.sender_id === conversation.clientId;
  const commission = conversation.commissions?.find((item) => item.id === row.commission_id);
  return {
    id: row.id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    senderName: isClient ? conversation.clientName : conversation.freelancerName,
    senderAvatar: isClient ? conversation.clientAvatar : conversation.freelancerAvatar,
    text: row.body,
    timestamp: row.created_at,
    commissionId: row.commission_id,
    commissionStatus: commission?.status ?? null,
    deliveryState: row.delivery_state ?? 'ready',
    expectedAttachments: row.expected_attachments ?? 0,
    files: row.delivery_state === 'ready' ? (row.files ?? []) : [],
  };
}
