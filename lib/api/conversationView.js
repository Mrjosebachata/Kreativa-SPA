// Agrupa solo para lectura. Ninguna conversación ni mensaje histórico se mueve.
const pairKey = (row) => [row.client_id, row.freelancer_id].sort().join(':');
const byTimeAndId = (a, b) =>
  new Date(a.created_at ?? 0) - new Date(b.created_at ?? 0) || Number(a.id) - Number(b.id);

export function assembleConversationThreads({
  conversations,
  messages,
  profiles,
  attachments,
  reads,
  commissions,
  reviews,
  userId,
}) {
  const profileById = new Map(profiles.map((profile) => [profile.id, profile]));
  const conversationById = new Map(conversations.map((conversation) => [conversation.id, conversation]));
  const commissionById = new Map(commissions.map((commission) => [commission.id, commission]));
  const reviewedIds = new Set(reviews.map((review) => review.commission_id));
  const readByConversation = new Map(reads.map((read) => [read.conversation_id, read.last_read_at]));
  const filesByMessage = new Map();
  for (const attachment of attachments) {
    if (!filesByMessage.has(attachment.message_id)) filesByMessage.set(attachment.message_id, []);
    filesByMessage.get(attachment.message_id).push(attachment.file_url);
  }

  const messagesByConversation = new Map();
  for (const message of messages) {
    if (!messagesByConversation.has(message.conversation_id)) {
      messagesByConversation.set(message.conversation_id, []);
    }
    messagesByConversation.get(message.conversation_id).push(message);
  }
  for (const rows of messagesByConversation.values()) rows.sort(byTimeAndId);

  const groups = new Map();
  for (const conversation of conversations) {
    const key = pairKey(conversation);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(conversation);
  }

  return [...groups.values()].map((rows) => {
    rows.sort(byTimeAndId);
    const canonical = rows[0];
    const conversationIds = rows.map((row) => row.id);
    const rawMessages = rows.flatMap((row) => messagesByConversation.get(row.id) ?? []).sort(byTimeAndId);
    const commissionIds = new Set(rows.map((row) => row.commission_id).filter(Boolean));
    for (const message of rawMessages) {
      if (message.commission_id) commissionIds.add(message.commission_id);
    }

    const threadCommissions = [...commissionIds]
      .map((id) => commissionById.get(id))
      .filter(Boolean)
      .sort(byTimeAndId)
      .map((commission) => ({
        id: commission.id,
        clientId: commission.client_id,
        freelancerId: commission.freelancer_id,
        gigId: commission.gig_id,
        title: commission.title,
        status: commission.status,
        hasReview: reviewedIds.has(commission.id),
      }));

    const threadMessages = rawMessages.map((message) => {
      const source = conversationById.get(message.conversation_id);
      const firstInSource = messagesByConversation.get(message.conversation_id)?.[0]?.id === message.id;
      const legacyRequestId = firstInSource && message.body?.startsWith('💼 Nueva solicitud de comisión:')
        ? source?.commission_id
        : null;
      const commissionId = message.commission_id ?? legacyRequestId ?? null;
      return {
        id: message.id,
        senderId: message.sender_id,
        senderName: profileById.get(message.sender_id)?.full_name ?? '',
        senderAvatar: profileById.get(message.sender_id)?.avatar_url ?? '',
        text: message.body,
        files: filesByMessage.get(message.id) ?? [],
        timestamp: message.created_at,
        commissionId,
        commissionStatus: commissionById.get(commissionId)?.status ?? null,
      };
    });

    const unreadCount = rawMessages.filter((message) => {
      if (message.sender_id === userId) return false;
      const source = conversationById.get(message.conversation_id);
      const lastRead = readByConversation.get(message.conversation_id) ?? source?.created_at;
      return new Date(message.created_at) > new Date(lastRead);
    }).length;
    const latestCommission = threadCommissions.at(-1) ?? null;
    const lastMessage = threadMessages.at(-1)?.timestamp ??
      rows.map((row) => row.last_message_at).filter(Boolean).sort().at(-1) ??
      canonical.created_at;

    return {
      id: canonical.id,
      conversationIds,
      gigId: latestCommission?.gigId ?? canonical.gig_id,
      commissionId: latestCommission?.id ?? canonical.commission_id,
      commissionStatus: latestCommission?.status ?? null,
      hasReview: latestCommission?.hasReview ?? false,
      commissions: threadCommissions,
      clientId: canonical.client_id,
      freelancerId: canonical.freelancer_id,
      subject: threadCommissions.length > 1
        ? `${threadCommissions.length} solicitudes de comisión`
        : canonical.subject,
      lastMessage,
      unreadCount,
      clientName: profileById.get(canonical.client_id)?.full_name ?? '',
      clientAvatar: profileById.get(canonical.client_id)?.avatar_url ?? '',
      freelancerName: profileById.get(canonical.freelancer_id)?.full_name ?? '',
      freelancerAvatar: profileById.get(canonical.freelancer_id)?.avatar_url ?? '',
      messages: threadMessages,
    };
  }).sort((a, b) => new Date(b.lastMessage ?? 0) - new Date(a.lastMessage ?? 0));
}
