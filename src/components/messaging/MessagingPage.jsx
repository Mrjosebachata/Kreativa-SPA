import { useEffect, useState } from 'react';
import ConversationList from './ConversationList';
import ChatWindow from './ChatWindow';

function MessagingPage({
  conversations,
  currentUserId,
  onBack,
  initialConversationId = null,
  onConversationsChange,
  messagingApi,
  variant = 'marketplace',
  backLabel = 'Volver a KREATIVA',
}) {
  const [selectedConversationId, setSelectedConversationId] = useState(initialConversationId);

  useEffect(() => {
    setSelectedConversationId(initialConversationId);
  }, [initialConversationId]);

  const selectedConversation = conversations.find(
    (conv) => conv.id === selectedConversationId
  );

  return (
    <div className="h-screen bg-cream-100 flex">
      <div className={`${selectedConversation ? 'hidden lg:flex' : 'flex'} w-full lg:w-96 border-r border-gold/40 flex-col`}>
        <div className="px-4 py-3 border-b border-gold/40 bg-cream-50">
          <button onClick={onBack} className="p-2 text-gold hover:bg-gold/10 rounded-lg"
            aria-label={backLabel}>←</button>
        </div>
        <ConversationList conversations={conversations} currentUserId={currentUserId}
          onSelectConversation={setSelectedConversationId} variant={variant} />
      </div>
      <div className={`${selectedConversation ? 'flex' : 'hidden lg:flex'} flex-1 flex-col min-w-0`}>
        {selectedConversation ? (
          <ChatWindow key={selectedConversation.id} conversation={selectedConversation}
            currentUserId={currentUserId} onBack={() => setSelectedConversationId(null)}
            onMessageSent={onConversationsChange} messagingApi={messagingApi} variant={variant} />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            <div className="text-6xl mb-4">💬</div>
            <h3 className="text-xl font-bold text-warm-800 mb-2">Selecciona una conversación</h3>
            <p className="text-warm-500 max-w-xs">Elige una conversación de la lista para empezar a chatear.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default MessagingPage;
