import assert from 'node:assert/strict';
import test from 'node:test';
import { assembleConversationThreads } from '../lib/api/conversationView.js';

const client = '11111111-1111-1111-1111-111111111111';
const isa = '22222222-2222-2222-2222-222222222222';
const other = '33333333-3333-3333-3333-333333333333';
const at = (minute) => `2026-11-23T12:${String(minute).padStart(2, '0')}:00Z`;

function threadData() {
  return {
    userId: client,
    profiles: [
      { id: client, full_name: 'Cliente' },
      { id: isa, full_name: 'Isa' },
      { id: other, full_name: 'Isa' },
    ],
    conversations: [
      { id: 10, gig_id: 1, commission_id: 100, client_id: client, freelancer_id: isa, subject: 'Logo', created_at: at(1), last_message_at: at(1) },
      { id: 20, gig_id: 3, commission_id: 300, client_id: client, freelancer_id: other, subject: 'Video', created_at: at(3), last_message_at: at(3) },
    ],
    messages: [
      { id: 1000, conversation_id: 10, commission_id: 100, sender_id: client, body: '💼 Nueva solicitud de comisión: "Logo"', created_at: at(1) },
      { id: 2000, conversation_id: 20, commission_id: 300, sender_id: client, body: '💼 Nueva solicitud de comisión: "Video"', created_at: at(3) },
    ],
    attachments: [],
    reads: [],
    commissions: [
      { id: 100, gig_id: 1, client_id: client, freelancer_id: isa, title: 'Logo', status: 'pending', created_at: at(1) },
      { id: 300, gig_id: 3, client_id: client, freelancer_id: other, title: 'Video', status: 'pending', created_at: at(3) },
    ],
    reviews: [],
  };
}

test('primera solicitud abre un hilo, otro freelancer conserva otro aunque se llame igual', () => {
  const threads = assembleConversationThreads(threadData());
  assert.equal(threads.length, 2);
  assert.deepEqual(threads.find((thread) => thread.freelancerId === isa).commissions.map((item) => item.id), [100]);
  assert.deepEqual(threads.find((thread) => thread.freelancerId === other).commissions.map((item) => item.id), [300]);
});

test('otra solicitud desde otro servicio comparte hilo y conserva estado e historial al recargar', () => {
  const data = threadData();
  data.commissions.push({ id: 101, gig_id: 2, client_id: client, freelancer_id: isa, title: 'Banner', status: 'accepted', created_at: at(4) });
  data.messages.push({ id: 1001, conversation_id: 10, commission_id: 101, sender_id: client, body: '💼 Nueva solicitud de comisión: "Banner"', created_at: at(4) });
  data.messages.push({ id: 1002, conversation_id: 10, commission_id: null, sender_id: isa, body: 'Recibido', created_at: at(5) });

  const threads = assembleConversationThreads(structuredClone(data));
  const isaThread = threads.find((thread) => thread.freelancerId === isa);
  assert.equal(threads.length, 2);
  assert.deepEqual(isaThread.commissions.map((item) => [item.id, item.status]), [[100, 'pending'], [101, 'accepted']]);
  assert.deepEqual(isaThread.messages.map((item) => item.text), [
    '💼 Nueva solicitud de comisión: "Logo"',
    '💼 Nueva solicitud de comisión: "Banner"',
    'Recibido',
  ]);
  assert.deepEqual(isaThread.messages.map((item) => item.commissionStatus), ['pending', 'accepted', null]);
});

test('duplicados históricos se muestran juntos sin modificar sus IDs ni sus mensajes', () => {
  const data = threadData();
  data.conversations.push({ id: 11, gig_id: 2, commission_id: 101, client_id: client, freelancer_id: isa, subject: 'Banner', created_at: at(2), last_message_at: at(2) });
  data.messages.push({ id: 1001, conversation_id: 11, commission_id: null, sender_id: client, body: '💼 Nueva solicitud de comisión: "Banner"', created_at: at(2) });
  data.commissions.push({ id: 101, gig_id: 2, client_id: client, freelancer_id: isa, title: 'Banner', status: 'completed', created_at: at(2) });

  const threads = assembleConversationThreads(data);
  const isaThread = threads.find((thread) => thread.freelancerId === isa);
  assert.equal(threads.length, 2);
  assert.equal(isaThread.id, 10);
  assert.deepEqual(isaThread.conversationIds, [10, 11]);
  assert.deepEqual(isaThread.messages.map((item) => item.commissionId), [100, 101]);
  assert.equal(data.conversations.length, 3);
  assert.equal(data.messages.length, 3);
});

test('el par de cuentas también se agrupa si invierte el rol de cliente', () => {
  const data = threadData();
  data.conversations.push({ id: 11, gig_id: 4, commission_id: 400, client_id: isa, freelancer_id: client, subject: 'Fotografía', created_at: at(4), last_message_at: at(4) });
  data.commissions.push({ id: 400, gig_id: 4, client_id: isa, freelancer_id: client, title: 'Fotografía', status: 'delivered', created_at: at(4) });
  data.messages.push({ id: 4000, conversation_id: 11, commission_id: 400, sender_id: isa, body: '💼 Nueva solicitud de comisión: "Fotografía"', created_at: at(4) });

  const threads = assembleConversationThreads(data);
  assert.equal(threads.length, 2);
  assert.deepEqual(threads.find((thread) => thread.id === 10).commissions.map((item) => item.id), [100, 400]);
});
