# Mensajería directa UNID

## Alcance

La bandeja de `/unid` usa `unid_direct_conversations`, `unid_direct_messages` y
`unid_direct_reads`. No comparte filas ni temas Realtime con las comisiones de
Kreativa. Los mensajes UNID son solo texto. El historial se lee desde Postgres
(30 mensajes iniciales, páginas anteriores y sincronización tras reconectar);
Broadcast contiene únicamente `conversation_id` y `message_id`. Los temas son
`unid:conversation:<uuid>` y `unid:inbox:<uuid>`, siempre privados.

Una conversación identifica el par ordenado de IDs de Auth y tiene una
restricción única en la base de datos. `open_unid_direct` reutiliza la misma
fila desde cualquiera de las dos cuentas, incluso ante aperturas simultáneas.

## Requisitos de identidad

Cada participante debe tener sesión de Supabase Auth, correo confirmado en
`auth.users.email_confirmed_at`, dominio institucional en el correo de
`auth.users` y `profiles.account_status = 'active'`. El dominio permitido se
lee de `public.unid_institutional_domains`, una tabla administrada por el
servidor que se inicia con `red.unid.mx` y admite sus subdominios. Ni el correo
del perfil ni `user_metadata` conceden acceso. No se introdujo un rol nuevo
para asociados: cualquier cuenta que cumpla estos requisitos puede escribir.

La configuración de registro del frontend usa `VITE_ALLOWED_EMAIL_DOMAINS`.
Si se configura con un dominio distinto o adicional, un administrador debe
revisar y sincronizar explícitamente `unid_institutional_domains` en el entorno
correcto antes de probar. La tabla no tiene permisos de escritura para el
navegador.

**Diferencia existente que sigue pendiente:** `AuthContext.jsx` considera
estudiante UNID a `profiles.account_role = 'student_unid'`, pero la migración
versionada `202607230001_auth_and_rls.sql` solo admite `user` y `admin`.
Esto puede impedir que estudiantes vean sus herramientas de perfil/proyecto
aunque su correo esté verificado. La mensajería directa no depende de ese rol
y no cambia dicha regla sin una definición institucional administrada por el
servidor. La pertenencia a UNID se interpreta aquí como correo institucional
verificado, no como matrícula o vínculo laboral comprobado.

## Aplicación en un Supabase aislado

1. Crear un proyecto local o aislado y aplicar las migraciones existentes en
   orden. Esta migración es
   `supabase/migrations/202612010001_unid_direct_messages.sql`; las migraciones
   locales previas de comisiones y Broadcast tienen fechas `20261123` y
   `20261130`. No aplicar a un proyecto compartido o de producción para estas
   pruebas.
2. Comprobar que la migración finalizó y que PostgREST recargó el esquema.
   Revisar en `realtime.messages` las políticas SELECT vigentes: la migración
   falla si existe alguna política ajena a la comercial esperada, porque una
   política permisiva podría abrir los temas UNID.
3. Verificar en la configuración de **ese entorno aislado** que los canales
   privados hagan cumplir Realtime Authorization. Supabase documenta que para
   imponer canales privados se debe desactivar “Allow public access”. Este
   cambio no modifica la configuración global. Si la configuración no es
   compatible, detener la prueba de seguridad hasta resolverla por separado.
4. Configurar la SPA de prueba con la URL y clave pública de ese Supabase y
   abrir `/unid`. Nunca usar credenciales de producción en los datos ficticios.

## Pruebas manuales pendientes en Supabase aislado

Crear cinco cuentas ficticias con perfiles activos: alumno y asociado con
correo `@red.unid.mx` confirmado; tercera cuenta institucional confirmada;
cuarta con dominio externo confirmado; quinta con `@red.unid.mx` sin confirmar.
Usar dos navegadores o sesiones separadas para alumno y asociado.

1. Abrir desde el perfil institucional elegible y desde “Nuevo mensaje” en la
   bandeja. Abrirlo de nuevo desde ambas cuentas; debe conservar el mismo ID.
   Lanzar dos aperturas simultáneas y verificar una sola fila del par.
2. Enviar texto en ambas direcciones con el chat abierto. Debe aparecer una
   sola vez sin recargar. Cerrar el chat de una cuenta, enviar desde la otra y
   comprobar vista previa, orden y no leídos en la bandeja separada de UNID.
3. Desconectar y reconectar una sesión, enviar durante el corte y comprobar
   que el historial recupera los mensajes en orden y sin duplicados. Con más
   de 30 mensajes, comprobar “Ver mensajes anteriores”. Cambiar de hilo y de
   cuenta sin que aparezcan mensajes del hilo/cuenta anterior.
4. Intentar `open_unid_direct`, `get_unid_direct_inbox`,
   `get_unid_direct_messages`, `send_unid_direct`, lectura directa de tablas y
   suscripción privada a `unid:conversation:<uuid>` desde la tercera cuenta,
   la externa y la institucional sin verificar. Solo los dos miembros deben
   poder recibir el Broadcast y leer el historial. Verificar también que el
   navegador no puede insertar directamente en `realtime.messages` ni en las
   tablas UNID.
5. Confirmar que no hay controles de adjuntos, comisión, entregas o reseñas en
   el chat UNID. Revisar en Red que el envío/recepción consulta solo el mensaje
   y el resumen necesarios. Comprobar catálogo UNID público en sesión anónima
   y la bandeja, solicitudes, estados y adjuntos del marketplace por separado.

## Pruebas locales disponibles

`node tests/unidDirectDb.test.mjs` inicia PostgreSQL temporal y prueba las
funciones, RLS, dominios, concurrencia, paginación, lecturas y los eventos
generados por el trigger. `node --test tests/conversationView.test.js
tests/messagingRealtime.test.js` verifica la lógica comercial compartida;
`node tests/commissionThreadsDb.test.mjs` prueba las comisiones en Postgres;
`npm run build` compila la SPA. El test de Postgres usa un sustituto de
`realtime.send`; **no equivale a una prueba WebSocket de Supabase**.

## Reversión

Antes de retirar una migración aplicada, conservar una copia de las tablas
`unid_direct_*`: contienen historial privado. Revertir primero el frontend
que usa los RPC y detener las sesiones de prueba. En un entorno aislado y con
la copia comprobada, retirar la política `unid_direct_private_receive`, el
trigger `broadcast_unid_direct_message`, las funciones `*_unid_direct*` y las
cuatro tablas nuevas, en ese orden de dependencias. No eliminar conversaciones
ni mensajes en un entorno con datos reales como parte de este cambio.
