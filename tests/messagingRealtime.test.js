import assert from 'node:assert/strict';
import test from 'node:test';
import { mapInboxSummary, mapThreadMessage, mergeMessagesById } from '../lib/api/messagingRealtime.js';

test('evento, respuesta local y sincronización se fusionan por ID en orden estable', () => {
  const t = '2026-11-30T10:00:00Z';
  const first = { id: 1, timestamp: t, text: 'primero' };
  const second = { id: 2, timestamp: t, text: 'segundo' };
  const merged = mergeMessagesById([second], [first, second, { ...second, deliveryState: 'ready' }]);
  assert.deepEqual(merged.map((row) => row.id), [1, 2]);
  assert.equal(merged[1].deliveryState, 'ready');
  assert.equal(mergeMessagesById(merged, [{ ...second, deliveryState: 'failed' }])[1].deliveryState, 'ready');
});

test('adjunto pendiente o fallido nunca se presenta como disponible', () => {
  const conversation = { clientId: 'client', clientName: 'Cliente', freelancerName: 'Freelancer', commissions: [] };
  const base = { id: 1, conversation_id: 3, sender_id: 'client', body: 'Archivo',
    created_at: '2026-11-30T10:00:00Z', files: ['https://example.test/file.png'] };
  assert.deepEqual(mapThreadMessage({ ...base, delivery_state: 'failed' }, conversation).files, []);
  assert.deepEqual(mapThreadMessage({ ...base, delivery_state: 'ready' }, conversation).files, base.files);
});

test('el resumen conserva las comisiones independientes sin descargar mensajes', () => {
  const row = { conversation_id: 3, conversation_ids: [3, 4], client_id: 'client',
    freelancer_id: 'freelancer', subject: 'Logo', created_at: '2026-11-30T10:00:00Z',
    last_message_id: 12, last_message_body: 'Listo', last_message_sender_id: 'freelancer',
    last_message_at: '2026-11-30T10:30:00Z', unread_count: 2,
    commissions: [{ id: 8, status: 'pending' }, { id: 9, status: 'accepted' }] };
  const summary = mapInboxSummary(row);
  assert.equal(summary.lastPreview.text, 'Listo');
  assert.equal(summary.unreadCount, 2);
  assert.deepEqual(summary.commissions.map((item) => [item.id, item.status]),
    [[8, 'pending'], [9, 'accepted']]);
});
