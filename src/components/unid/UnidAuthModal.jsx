import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../../lib/auth/AuthContext';
import { getAllowedEmailDomainsLabel } from '../../../lib/auth/emailPolicy';

const REGULATION_DOCUMENT_URL = '/unid-reglamento-general-alumnos.pdf';

const ERROR_MESSAGES = {
  institutional_email_required: 'Usa tu correo institucional de la UNID.',
  invalid_credentials: 'Correo o contraseña incorrectos.',
  user_already_exists: 'Ya existe una cuenta con ese correo.',
  email_exists: 'Ya existe una cuenta con ese correo.',
  weak_password: 'La contraseña debe tener al menos 6 caracteres.',
};

function translateError(error) {
  if (error?.code && ERROR_MESSAGES[error.code]) return ERROR_MESSAGES[error.code];

  const message = error?.message ?? 'No se pudo completar la autenticación.';
  if (message === 'Invalid login credentials') return ERROR_MESSAGES.invalid_credentials;
  if (message.toLowerCase().includes('already registered')) {
    return ERROR_MESSAGES.user_already_exists;
  }
  return message;
}

export default function UnidAuthModal({ isOpen, initialMode = 'signin', onClose, allowSignup = true }) {
  const {
    isAuthAvailable,
    signInInstitutional,
    signUpInstitutional,
  } = useAuth();
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [hasAcceptedLegal, setHasAcceptedLegal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const emailRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    setMode(!allowSignup && initialMode === 'signup' ? 'signin' : initialMode);
    setError(null);
    setSuccessMessage(null);
    setTimeout(() => emailRef.current?.focus(), 0);

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [allowSignup, initialMode, isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setIsSubmitting(true);

    try {
      const result = mode === 'signin'
        ? await signInInstitutional(email, password)
        : await signUpInstitutional(email, password, fullName);

      if (mode === 'signin' || result.session) {
        onClose();
      } else {
        setSuccessMessage('Cuenta creada. Revisa tu correo institucional para confirmarla.');
        setPassword('');
      }
    } catch (authError) {
      console.error('Error de autenticación UNID:', authError);
      setError(translateError(authError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const changeMode = () => {
    setMode((current) => (current === 'signin' ? 'signup' : 'signin'));
    setError(null);
    setSuccessMessage(null);
    setPassword('');
    setShowPassword(false);
    setHasAcceptedLegal(false);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#03002E]/60 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="unid-auth-title"
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-[#FFC514]/50 bg-[#F8F4EF] p-6 shadow-2xl sm:p-8"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[#C49A00]">
              Comunidad UNID
            </p>
            <h2 id="unid-auth-title" className="text-2xl font-bold text-[#03002E]">
              {mode === 'signin' ? 'Acceso institucional' : 'Crea tu cuenta UNID'}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Usa tu correo institucional para entrar a este espacio.
            </p>
          </div>
          <button type="button" onClick={onClose} disabled={isSubmitting} className="p-2 text-[#03002E]" aria-label="Cerrar">
            <span className="text-2xl" aria-hidden="true">×</span>
          </button>
        </div>

        {!isAuthAvailable ? (
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            La autenticación todavía no está configurada.
          </p>
        ) : successMessage ? (
          <div className="text-center">
            <p className="text-sm leading-relaxed text-slate-700">{successMessage}</p>
            <button type="button" onClick={() => { setSuccessMessage(null); setMode('signin'); }} className="mt-5 font-semibold text-[#03002E] underline">
              Ir a iniciar sesión
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && allowSignup && (
              <label className="block text-sm font-semibold text-[#03002E]">
                Nombre completo
                <input value={fullName} onChange={(event) => setFullName(event.target.value)} required maxLength={100} className="mt-1.5 w-full rounded-xl border border-[#03002E]/20 bg-white px-4 py-3 font-normal outline-none focus:border-[#03002E] focus:ring-2 focus:ring-[#FFC514]/40" />
              </label>
            )}

            <label className="block text-sm font-semibold text-[#03002E]">
              Correo institucional
              <input ref={emailRef} type="email" value={email} onChange={(event) => setEmail(event.target.value)} required placeholder={`tu${getAllowedEmailDomainsLabel().split(',')[0]}`} autoComplete="email" className="mt-1.5 w-full rounded-xl border border-[#03002E]/20 bg-white px-4 py-3 font-normal outline-none focus:border-[#03002E] focus:ring-2 focus:ring-[#FFC514]/40" />
              <span className="mt-1 block text-xs font-normal text-slate-500">Dominios permitidos: {getAllowedEmailDomainsLabel()}</span>
            </label>

            <label className="block text-sm font-semibold text-[#03002E]">
              Contraseña
              <div className="relative mt-1.5">
                <input type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={6} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} className="w-full rounded-xl border border-[#03002E]/20 bg-white px-4 py-3 pr-16 font-normal outline-none focus:border-[#03002E] focus:ring-2 focus:ring-[#FFC514]/40" />
                <button type="button" onClick={() => setShowPassword((visible) => !visible)} className="absolute inset-y-0 right-3 text-xs font-semibold text-[#03002E] underline" aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                  {showPassword ? 'Ocultar' : 'Ver'}
                </button>
              </div>
            </label>

            {mode === 'signup' && allowSignup && (
              <div className="space-y-2">
                <label className="flex items-start gap-2 text-xs leading-5 text-slate-600">
                  <input type="checkbox" checked={hasAcceptedLegal} onChange={(event) => setHasAcceptedLegal(event.target.checked)} required className="mt-1 h-4 w-4 flex-shrink-0 accent-[#03002E]" />
                  <span>
                    He leído y acepto los{' '}
                    <a href={REGULATION_DOCUMENT_URL} target="_blank" rel="noreferrer" className="font-semibold text-[#C49A00] underline hover:text-[#03002E]">
                      términos y condiciones
                    </a>{' '}
                    y el{' '}
                    <a href={REGULATION_DOCUMENT_URL} target="_blank" rel="noreferrer" className="font-semibold text-[#C49A00] underline hover:text-[#03002E]">
                      aviso de privacidad
                    </a>.
                  </span>
                </label>
                <a href={REGULATION_DOCUMENT_URL} target="_blank" rel="noreferrer" className="ml-6 inline-flex text-xs font-semibold text-[#C49A00] underline hover:text-[#03002E]">
                  Consultar reglamento completo
                </a>
              </div>
            )}

            {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

            <button type="submit" disabled={isSubmitting || (mode === 'signup' && !hasAcceptedLegal)} className="w-full rounded-xl bg-[#03002E] py-3 text-sm font-bold text-white transition hover:bg-[#17114F] disabled:cursor-not-allowed disabled:opacity-60">
              {isSubmitting ? 'Un momento...' : mode === 'signin' ? 'Iniciar sesión en UNID' : 'Crear cuenta UNID'}
            </button>

            {allowSignup && (
              <p className="text-center text-sm text-slate-600">
                {mode === 'signin' ? '¿Aún no tienes cuenta?' : '¿Ya tienes cuenta?'}{' '}
                <button type="button" onClick={changeMode} className="font-semibold text-[#03002E] underline">
                  {mode === 'signin' ? 'Regístrate' : 'Inicia sesión'}
                </button>
              </p>
            )}
          </form>
        )}
      </section>
    </div>
  );
}
