import { supabase } from '../supabaseClient';

export function subscribePrivateBroadcast(topic, onMessage, onSubscribed) {
  if (!supabase) return () => {};
  let active = true;
  let channel;
  void (async () => {
    try {
      await supabase.realtime.setAuth();
      if (!active) return;
      channel = supabase.channel(topic, { config: { private: true } })
        .on('broadcast', { event: 'message_ready' }, ({ payload }) => onMessage(payload))
        .subscribe((status) => {
          if (active && status === 'SUBSCRIBED') onSubscribed?.();
          if (active && status === 'CHANNEL_ERROR') console.error(`Error de Realtime en ${topic}`);
        });
    } catch (error) { if (active) console.error('No se pudo suscribir al chat:', error); }
  })();
  return () => { active = false; if (channel) void supabase.removeChannel(channel); };
}
