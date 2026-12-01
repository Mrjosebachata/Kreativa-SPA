import { useEffect, useState } from 'react';
import MessagingPage from '../messaging/MessagingPage';
import * as unidMessaging from '../../../lib/api/unidMessaging';

export default function UnidMessagesPage({
  conversations, currentUserId, initialConversationId, onBack, onOpenPerson,
  onConversationsChange,
}) {
  const [showContacts, setShowContacts] = useState(false);
  const [search, setSearch] = useState('');
  const [contacts, setContacts] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!showContacts) return undefined;
    let active = true;
    const timeout = window.setTimeout(() => {
      unidMessaging.listUnidContacts(search)
        .then((rows) => { if (active) setContacts(rows); })
        .catch((cause) => { if (active) setError(cause.message); });
    }, 250);
    return () => { active = false; window.clearTimeout(timeout); };
  }, [search, showContacts]);

  return (
    <div className="bg-[#EAF3FB]">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-[#03002E]">Mensajes UNID</h1>
          <button type="button" onClick={() => setShowContacts((value) => !value)}
            className="rounded-full bg-[#FFC514] px-4 py-2 text-sm font-bold text-[#03002E]">
            {showContacts ? 'Cerrar búsqueda' : 'Nuevo mensaje'}
          </button>
        </div>
        {showContacts && <div className="mt-4 rounded-2xl bg-white p-4 shadow-sm">
          <label className="block text-sm font-semibold text-[#03002E]" htmlFor="unid-contact-search">Buscar persona de UNID</label>
          <input id="unid-contact-search" value={search} onChange={(event) => setSearch(event.target.value)}
            className="mt-2 w-full rounded-xl border border-[#03002E]/20 px-3 py-2" placeholder="Nombre" />
          {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
          <div className="mt-3 max-h-40 overflow-y-auto">
            {contacts.map((contact) => <button key={contact.id} type="button"
              onClick={() => { void onOpenPerson(contact.id); setShowContacts(false); }}
              className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-[#EAF3FB]">
              {contact.avatar_url ? <img src={contact.avatar_url} alt="" className="h-8 w-8 rounded-full object-cover" />
                : <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FFC514] font-bold">{contact.full_name?.[0] ?? 'U'}</span>}
              <span>{contact.full_name || 'Miembro UNID'}</span>
            </button>)}
            {!contacts.length && !error && <p className="text-sm text-slate-500">No hay personas disponibles.</p>}
          </div>
        </div>}
      </div>
      <MessagingPage conversations={conversations} currentUserId={currentUserId}
        initialConversationId={initialConversationId} onBack={onBack}
        onConversationsChange={onConversationsChange} messagingApi={unidMessaging}
        variant="unid" backLabel="Volver a UNID" />
    </div>
  );
}
