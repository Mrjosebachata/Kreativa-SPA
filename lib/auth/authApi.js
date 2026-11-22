import { supabase } from '../supabaseClient';
import {
  INSTITUTIONAL_EMAIL_ERROR,
  NORMAL_SIGNUP_EMAIL_ERROR,
  isInstitutionalEmail,
} from './emailPolicy';

const AUTH_NOT_CONFIGURED_MESSAGE =
  'La autenticación todavía no está configurada en este entorno.';

function requireSupabase() {
  if (!supabase) {
    throw new Error(AUTH_NOT_CONFIGURED_MESSAGE);
  }

  return supabase;
}

function validateInstitutionalEmail(email) {
  const normalizedEmail = email.trim().toLowerCase();

  if (!isInstitutionalEmail(normalizedEmail)) {
    const error = new Error(INSTITUTIONAL_EMAIL_ERROR);
    error.code = 'institutional_email_required';
    throw error;
  }

  return normalizedEmail;
}

async function signUpWithoutInstitutionalEmail(email, password, fullName) {
  const client = requireSupabase();
  const normalizedEmail = email.trim().toLowerCase();

  if (isInstitutionalEmail(normalizedEmail)) {
    const error = new Error(NORMAL_SIGNUP_EMAIL_ERROR);
    error.code = 'institutional_signup_in_unid_only';
    throw error;
  }

  const { data, error } = await client.auth.signUp({
    email: normalizedEmail,
    password,
    options: {
      data: { full_name: fullName.trim() },
      emailRedirectTo: window.location.origin,
    },
  });

  if (error) throw error;
  return data;
}

export async function signUpWithEmail(email, password, fullName) {
  return signUpWithoutInstitutionalEmail(email, password, fullName);
}

export async function signInWithEmail(email, password) {
  const client = requireSupabase();
  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) throw error;
  return data;
}

export async function signUpWithInstitutionalEmail(email, password, fullName) {
  const normalizedEmail = validateInstitutionalEmail(email);
  return signUpWithInstitutionalEmailInternal(normalizedEmail, password, fullName);
}

async function signUpWithInstitutionalEmailInternal(email, password, fullName) {
  const client = requireSupabase();
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName.trim() },
      emailRedirectTo: window.location.origin,
    },
  });

  if (error) throw error;
  return data;
}

export async function signInWithInstitutionalEmail(email, password) {
  const normalizedEmail = validateInstitutionalEmail(email);
  return signInWithEmail(normalizedEmail, password);
}

export async function signOut() {
  const client = requireSupabase();
  const { error } = await client.auth.signOut();

  if (error) throw error;
}

export async function fetchProfile(userId) {
  if (!userId || !supabase) return null;

  // La migración de autenticación crea este RPC para devolver únicamente
  // el perfil privado del usuario actual, incluido su nivel de acceso.
  const { data, error } = await supabase.rpc('get_my_profile_for_kreativa');

  if (!error) {
    return Array.isArray(data) ? (data[0] ?? null) : data;
  }

  // Compatibilidad durante la instalación: si el RPC aún no existe,
  // conserva el login y carga solamente los campos públicos del perfil.
  if (error.code === 'PGRST202' || error.code === '42883') {
    const { data: fallbackProfile, error: fallbackError } = await supabase
      .from('profiles')
      .select('id, full_name, avatar_url, role, location')
      .eq('id', userId)
      .maybeSingle();

    if (fallbackError) throw fallbackError;
    return fallbackProfile
      ? {
          ...fallbackProfile,
          marketplace_role: fallbackProfile.role,
          account_role: 'user',
        }
      : null;
  }

  throw error;
}

export { AUTH_NOT_CONFIGURED_MESSAGE };
