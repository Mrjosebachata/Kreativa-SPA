# Mensajería privada con Supabase Realtime Broadcast

## Estado local

Implementación en `dev/kreativa-local`. No se aplicaron migraciones a un proyecto remoto ni se hizo deploy o push. La prueba PostgreSQL temporal valida SQL y permisos, pero no sustituye una prueba de WebSockets de Supabase con dos navegadores.

## Aplicación en el entorno correcto

1. Usa un proyecto Supabase **aislado** con datos de prueba, Auth, Storage y Realtime activos. Confirma el proyecto con `supabase status` o el URL del Dashboard antes de migrar; no uses el proyecto compartido ni producción para validar.
2. Aplica primero `supabase/migrations/202611230001_commission_conversation_threads.sql` si ese entorno aún no la tiene. Después aplica `supabase/migrations/202611300001_private_messaging_broadcast.sql`. Con la CLI actual, `supabase start` y `supabase db reset` reconstruyen **solo la base local**; no ejecutes `db reset --remote`. Para un proyecto de prueba remoto, verifica `supabase migration list --remote=<ref-aislado>` y `supabase db push --remote=<ref-aislado> --dry-run` antes de `supabase db push --remote=<ref-aislado>`. Ese último comando aplica **todas** las migraciones pendientes, así que confirma la lista y el destino antes de ejecutarlo.
3. La migración se detiene si encuentra otra política `SELECT` o `ALL` en `realtime.messages`. Inspecciona `select policyname, cmd, roles, qual from pg_policies where schemaname='realtime' and tablename='messages';`. Una política permisiva adicional podría dejar entrar a usuarios ajenos, porque las políticas permisivas se combinan con OR. Resuelve el conflicto con una política que restrinja cada tema antes de repetir la migración. No cambies el ajuste global de Realtime.
4. Publica la versión de la SPA que usa los nuevos RPC y Broadcast solo después de aplicar las migraciones al **mismo entorno**. Configura `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` de ese entorno de prueba. El navegador solo se suscribe a canales `private: true`; no tiene política para emitir eventos de mensajes.

## Prueba manual pendiente en Supabase aislado

Abre dos sesiones independientes, cliente y freelancer, y una tercera con una cuenta ajena. Usa un servicio del freelancer y dos comisiones distintas para el mismo par.

- Envía texto en ambos sentidos sin recargar. Comprueba que el remitente ve un solo mensaje y que el destinatario lo recibe en el mismo hilo.
- Cierra el chat del destinatario y envía otro texto. Comprueba vista previa, orden y no leídos en la bandeja. Abre el chat y confirma que baja el contador.
- Limita la velocidad de red en DevTools y envía un adjunto. Debe mostrarse al destinatario solo cuando termine la subida. Simula un fallo de Storage, comprueba el mensaje fallido solo en el remitente, reintenta con los mismos archivos y confirma que se conserva el ID y aparece una sola vez.
- Desconecta la red de un navegador, envía varios mensajes desde el otro y reconecta. La sincronización debe recuperar los faltantes en orden y sin duplicados. Cambia de conversación y confirma que no se mezclan mensajes.
- Desde la tercera cuenta intenta unirse a `conversation:<id>` y leer `messages` o `get_thread_messages` de ese par. Debe recibir denegación o cero filas.
- Solicita dos comisiones desde servicios distintos del mismo freelancer y otra a un freelancer distinto. La primera pareja debe tener un solo hilo y dos comisiones con estados independientes; el otro freelancer, otro hilo.
- En la pestaña Red, al enviar o recibir un mensaje deben verse una consulta de mensaje y una de resumen puntuales. La carga inicial del chat usa 30 filas y `get_thread_messages` pagina las anteriores. No debe repetirse una descarga de todos los historiales ni de todos los adjuntos.

## Reversión

Haz una copia de seguridad del entorno de prueba. Revierte la SPA a la versión anterior y ejecuta el archivo `ROLLBACK_MESSAGING_REALTIME.sql` en ese **mismo** entorno. El rollback deja las columnas `delivery_state` y `expected_attachments` y las filas pendientes/fallidas intactas para no perder datos; oculta esas filas a la versión anterior. Luego verifica las políticas y los mensajes antes de cualquier cambio adicional. La migración anterior de conversaciones y comisiones es independiente y no se revierte aquí.

## Comprobación local

`node --test tests/conversationView.test.js tests/messagingRealtime.test.js`

`node tests/commissionThreadsDb.test.mjs` (requiere PostgreSQL local)

`npm run build`
