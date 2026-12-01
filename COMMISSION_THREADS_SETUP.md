# Hilos de mensajería para comisiones

## Qué cambia

- `202611230001_commission_conversation_threads.sql` añade `messages.commission_id` y la función `create_commission_request`. La función crea comisión y mensaje en una transacción, busca el hilo por los dos IDs de cuenta y bloquea ese par durante la creación. Dos solicitudes simultáneas no crean dos hilos.
- La inserción directa en `conversations` se retira al rol `authenticated`; el frontend utiliza la función SQL.
- Una solicitud nueva a otro servicio del mismo freelancer se añade como otro mensaje, con su propio `commission_id` y estado.
- La bandeja agrupa por el par de IDs. Si ya existen varios hilos de ese par, muestra sus mensajes en orden cronológico y marca como leídos todos los IDs originales. La nueva escritura utiliza el hilo más antiguo. No se mueve ni borra ningún registro histórico.

## Publicación posterior

Este cambio está preparado solo en local. La migración y el frontend nuevo deben activarse en una misma ventana de publicación: el cliente nuevo necesita la RPC, y el cliente antiguo ya no podrá insertar conversaciones directamente después de aplicar la migración. No ejecutar la migración sobre producción mientras el cliente antiguo siga aceptando solicitudes.

Para revisar posibles duplicados históricos antes de cualquier consolidación física:

```sql
select least(client_id, freelancer_id) as cuenta_1,
       greatest(client_id, freelancer_id) as cuenta_2,
       count(*) as conversaciones,
       array_agg(id order by created_at, id) as ids
from public.conversations
group by 1, 2
having count(*) > 1;
```

Si más adelante se decide consolidar filas, primero hay que respaldar y auditar `conversations`, `messages`, `message_attachments`, `conversation_reads`, `commissions` y `reviews`; conservar la relación de cada mensaje de solicitud con su comisión; trasladar mensajes y estados de lectura al hilo canónico; verificar conteos e historial por par; y solo después considerar archivar las filas sobrantes. Este trabajo no forma parte del cambio actual.

## Pruebas locales

```powershell
node --test tests/conversationView.test.js
node tests/commissionThreadsDb.test.mjs
npm run build
```

La segunda prueba necesita PostgreSQL 18 instalado localmente, crea una base desechable en la carpeta temporal y no se conecta a Supabase.
