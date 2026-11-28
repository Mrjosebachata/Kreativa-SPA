import { useEffect, useState } from 'react';
import { fetchCreativeProfile, saveCreativeProfile } from '../../../lib/api/creativeProfile';
import { useAuth } from '../../../lib/auth/AuthContext';
import { formatCareerName, UNID_ACADEMIC_LEVELS, UNID_CAREERS, UNID_MASTERS_LABEL } from './unidCatalog';

export default function UnidProfileSettingsPage({ onBack }) {
  const { user, profile, refreshProfile } = useAuth();
  const draftKey = user?.id ? `unid-profile-draft:${user.id}` : null;
  const [form, setForm] = useState({ publicName: '', fullBio: '', skillsText: '', unidCareer: '', unidQuarter: '' });
  const [creativeProfile, setCreativeProfile] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;

    fetchCreativeProfile(user?.id)
      .then((data) => {
        if (!mounted) return;
        setCreativeProfile(data);
        const serverForm = {
          publicName: profile?.full_name || user?.user_metadata?.full_name || '',
          fullBio: data.fullBio,
          skillsText: data.skills.join(', '),
          unidCareer: profile?.unid_career || '',
          unidQuarter: profile?.unid_quarter ? String(profile.unid_quarter) : '',
        };
        let draft = null;
        try {
          draft = draftKey ? JSON.parse(localStorage.getItem(draftKey) || 'null') : null;
        } catch (storageError) {
          console.warn('No se pudo recuperar el borrador del perfil UNID:', storageError);
        }
        setForm(draft ? { ...serverForm, ...draft } : serverForm);
        setAvatarPreview(data.avatarUrl);
      })
      .catch((loadError) => {
        console.error('Error cargando el perfil UNID:', loadError);
        if (mounted) setError('No se pudo cargar tu perfil creativo.');
      })
      .finally(() => mounted && setIsLoading(false));

    return () => { mounted = false; };
  }, [profile?.full_name, user]);

  const updateForm = (field, value) => {
    setForm((current) => {
      const next = { ...current, [field]: value };
      if (draftKey) {
        try {
          localStorage.setItem(draftKey, JSON.stringify(next));
        } catch (storageError) {
          console.warn('No se pudo guardar el borrador del perfil UNID:', storageError);
        }
      }
      return next;
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    setError(null);
    setMessage(null);

    try {
      const skills = form.skillsText
        .split(',')
        .map((skill) => skill.trim())
        .filter(Boolean)
        .slice(0, 10);

      const saved = await saveCreativeProfile({
        publicName: form.publicName,
        fullBio: form.fullBio,
        unidCareer: form.unidCareer,
        unidQuarter: form.unidQuarter,
        avatarUrl: creativeProfile?.avatarUrl || '',
        avatarFile,
        bannerUrl: creativeProfile?.bannerUrl || '',
        bannerFile: null,
        themePrimary: creativeProfile?.themePrimary || '#03002E',
        themeBackground: creativeProfile?.themeBackground || '#F8F4EF',
        skills,
        portfolioUrls: creativeProfile?.portfolioUrls || [],
        contactLinks: creativeProfile?.contactLinks || [],
      });

      setCreativeProfile((current) => ({ ...current, ...saved }));
      if (draftKey) localStorage.removeItem(draftKey);
      setAvatarFile(null);
      setAvatarPreview(saved.avatarUrl || '');
      await refreshProfile();
      setMessage('Perfil UNID actualizado correctamente.');
    } catch (saveError) {
      console.error('Error guardando el perfil UNID:', saveError);
      setError(saveError.message || 'No se pudo guardar el perfil.');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <div className="flex min-h-[60vh] items-center justify-center bg-[#F8F4EF] text-sm text-slate-500">Cargando tu perfil UNID...</div>;
  }

  return (
    <main className="min-h-screen bg-[#F8F4EF] pb-20">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <button type="button" onClick={onBack} className="mb-6 rounded-lg px-3 py-2 text-sm font-semibold text-[#03002E] hover:bg-white">← Volver a mi perfil</button>
        <div className="rounded-3xl border border-[#FFC514]/50 bg-white p-6 shadow-sm sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C49A00]">Comunidad UNID</p>
          <h1 className="mt-2 text-3xl font-bold text-[#03002E]">Personalizar perfil creativo</h1>
          <p className="mt-2 text-sm text-slate-500">Actualiza la información que verán otros estudiantes.</p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-6">
            <label className="block text-sm font-semibold text-[#03002E]">
              Nombre público
              <input value={form.publicName} onChange={(event) => updateForm('publicName', event.target.value)} required maxLength={100} className="mt-2 w-full rounded-xl border border-[#03002E]/15 bg-[#F8F4EF] px-4 py-3 font-normal outline-none focus:border-[#03002E] focus:ring-2 focus:ring-[#FFC514]/40" />
            </label>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-[#03002E]">
                Carrera
                <select required value={form.unidCareer} onChange={(event) => updateForm('unidCareer', event.target.value)} className="mt-2 w-full rounded-xl border border-[#03002E]/15 bg-[#F8F4EF] px-4 py-3 font-normal outline-none focus:border-[#03002E] focus:ring-2 focus:ring-[#FFC514]/40">
                  <option value="">Selecciona tu carrera</option>
                  {UNID_CAREERS.map((career) => <option key={career} value={career}>{formatCareerName(career)}</option>)}
                </select>
              </label>
              <label className="block text-sm font-semibold text-[#03002E]">
                Nivel académico
                <select required value={form.unidQuarter} onChange={(event) => updateForm('unidQuarter', event.target.value)} className="mt-2 w-full rounded-xl border border-[#03002E]/15 bg-[#F8F4EF] px-4 py-3 font-normal outline-none focus:border-[#03002E] focus:ring-2 focus:ring-[#FFC514]/40">
                  <option value="">Selecciona tu nivel académico</option>
                  {UNID_ACADEMIC_LEVELS.map((level) => <option key={level} value={level}>{`${level}º cuatrimestre`}</option>)}
                  <option value={UNID_MASTERS_LABEL} disabled>{UNID_MASTERS_LABEL} (próximamente)</option>
                </select>
                <span className="mt-1 block text-xs font-normal text-slate-500">La opción Maestría estará disponible posteriormente.</span>
              </label>
            </div>
            <label className="block text-sm font-semibold text-[#03002E]">
              Acerca de ti
              <textarea value={form.fullBio} onChange={(event) => updateForm('fullBio', event.target.value)} required minLength={40} maxLength={1200} rows={7} className="mt-2 w-full resize-y rounded-xl border border-[#03002E]/15 bg-[#F8F4EF] px-4 py-3 font-normal outline-none focus:border-[#03002E] focus:ring-2 focus:ring-[#FFC514]/40" />
            </label>
            <label className="block text-sm font-semibold text-[#03002E]">
              Habilidades
              <input value={form.skillsText} onChange={(event) => updateForm('skillsText', event.target.value)} required placeholder="Branding, Ilustración, UI / UX" className="mt-2 w-full rounded-xl border border-[#03002E]/15 bg-[#F8F4EF] px-4 py-3 font-normal outline-none focus:border-[#03002E] focus:ring-2 focus:ring-[#FFC514]/40" />
              <span className="mt-1 block text-xs font-normal text-slate-500">Sepáralas con comas.</span>
            </label>
            <label className="block text-sm font-semibold text-[#03002E]">
              Foto de perfil
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { const file = event.target.files?.[0] || null; setAvatarFile(file); if (file) setAvatarPreview(URL.createObjectURL(file)); }} className="mt-2 block w-full text-sm font-normal text-slate-500" />
            </label>
            {avatarPreview && <img src={avatarPreview} alt="Vista previa del perfil" className="h-24 w-24 rounded-2xl object-cover" />}

            {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
            {message && <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p>}
            <button type="submit" disabled={isSaving} className="rounded-xl bg-[#03002E] px-6 py-3 text-sm font-bold text-white hover:bg-[#17114F] disabled:opacity-60">{isSaving ? 'Guardando...' : 'Guardar cambios'}</button>
          </form>
        </div>
      </div>
    </main>
  );
}
