import { supabase } from '../supabaseClient';
import { uploadFile, removePublicFiles } from './storage';

/**
 * Crea la comisión y su mensaje en una sola transacción de Supabase.
 * La función SQL serializa las solicitudes del mismo par de cuentas.
 *
 * @param {Object} params
 * @param {number} params.gigId
 * @param {string} params.clientId
 * @param {string} params.freelancerId
 * @param {string} params.title
 * @param {string} params.description
 * @param {number} params.budget
 * @param {string} params.timeline
 * @param {File[]} params.files
 * @returns {Promise<object>} identificadores y posible aviso de adjuntos
 */
export async function createCommission({
  gigId,
  clientId,
  freelancerId,
  title,
  description,
  budget,
  timeline,
  files = [],
}) {
  if (!supabase) throw new Error('Supabase no está conectado.');

  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || auth.user?.id !== clientId) {
    throw new Error('Inicia sesión para solicitar una comisión.');
  }

  const { data: request, error: requestError } = await supabase
    .rpc('create_commission_request', {
      p_gig_id: gigId,
      p_freelancer_id: freelancerId,
      p_title: title,
      p_description: description,
      p_budget: budget,
      p_timeline: timeline,
      p_attachment_count: files.length,
    })
    .single();
  if (requestError) throw requestError;

  // La solicitud ya existe aunque falle Storage: no se debe inducir un reenvío.
  let attachmentWarning = null;
  if (files.length > 0) {
    let attachmentUrls = [];
    let metadataSaved = false;
    try {
      const results = await Promise.allSettled(files.map((file) => uploadFile('commission-attachments', file)));
      attachmentUrls = results.filter((item) => item.status === 'fulfilled').map((item) => item.value);
      const failed = results.find((item) => item.status === 'rejected');
      if (failed) throw failed.reason;
      const { error: attachmentsError } = await supabase
        .from('commission_attachments')
        .insert(attachmentUrls.map((url, index) => ({
          commission_id: request.commission_id,
          file_url: url,
          file_name: files[index].name,
        })));
      if (attachmentsError) throw attachmentsError;
      metadataSaved = true;

      const { error: messageAttachmentsError } = await supabase
        .from('message_attachments')
        .insert(attachmentUrls.map((url, index) => ({
          message_id: request.message_id,
          file_url: url,
          file_type: 'image',
          file_name: files[index].name,
        })));
      if (messageAttachmentsError) throw messageAttachmentsError;
      const { error: finalizeError } = await supabase.rpc('finalize_message', {
        p_message_id: request.message_id,
      });
      if (finalizeError) throw finalizeError;
    } catch (error) {
      console.error('La comisión se creó, pero fallaron sus adjuntos:', error);
      if (!metadataSaved && attachmentUrls.length) {
        await removePublicFiles('commission-attachments', attachmentUrls).catch(console.error);
      }
      const { error: failError } = await supabase.rpc('fail_message', { p_message_id: request.message_id });
      if (failError) console.error('No se pudo registrar el fallo del adjunto:', failError);
      attachmentWarning = 'La solicitud se creó, pero sus adjuntos no se enviaron. Abre el chat para reintentarlos en el mismo mensaje.';
    }
  }

  return {
    id: request.commission_id,
    conversationId: request.conversation_id,
    attachmentWarning,
  };
}
