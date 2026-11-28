import { useEffect, useState } from 'react';
import { createUnidProject, updateUnidProject } from '../../../lib/api/unidProjects';
import { removePublicFiles, uploadFile } from '../../../lib/api/storage';
import { useAuth } from '../../../lib/auth/AuthContext';

const CATEGORIES = ['Diseño Gráfico', 'Ilustración', 'Fotografía', 'Desarrollo Web', 'Animación', 'Otros'];
const STATUSES = ['En proceso', 'Implementando', 'Completado'];

export default function UnidProjectForm({ onBack, onCreated, onUpdated, project = null }) {
  const { user } = useAuth();
  const isEditing = Boolean(project?.id);
  const draftKey = user?.id ? `unid-project-${isEditing ? `edit:${project.id}` : 'draft'}:${user.id}` : null;
  const initialForm = {
    title: project?.title || '',
    category: project?.category || CATEGORIES[0],
    status: project?.status || STATUSES[0],
    description: project?.description || '',
    coverUrl: project?.image || '',
    projectUrl: project?.projectUrl || '',
    tags: Array.isArray(project?.tags) ? project.tags.join(', ') : '',
  };
  const [form, setForm] = useState(initialForm);
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!draftKey) return;
    try {
      const draft = JSON.parse(localStorage.getItem(draftKey) || 'null');
      if (draft) setForm((current) => ({ ...current, ...draft }));
    } catch (storageError) {
      console.warn('No se pudo recuperar el borrador del proyecto:', storageError);
    }
  }, [draftKey]);

  const update = (field) => (event) => {
    setForm((current) => {
      const next = { ...current, [field]: event.target.value };
      if (draftKey) localStorage.setItem(draftKey, JSON.stringify(next));
      return next;
    });
  };

  const handleCoverChange = (event) => {
    const file = event.target.files?.[0] || null;
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('La portada debe ser JPG, PNG o WEBP.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('La portada no puede superar 10 MB.');
      return;
    }
    setError('');
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setIsSaving(true);
    let uploadedCoverUrl = '';
    try {
      uploadedCoverUrl = coverFile ? await uploadFile('service-images', coverFile) : form.coverUrl;
      const savedProject = isEditing ? await updateUnidProject({
        id: project.id,
        ...form,
        coverUrl: uploadedCoverUrl,
        tags: form.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
      }) : await createUnidProject({
        ...form,
        coverUrl: uploadedCoverUrl,
        tags: form.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
      });
      if (draftKey) localStorage.removeItem(draftKey);
      if (isEditing) onUpdated(savedProject);
      else onCreated(savedProject);
    } catch (saveError) {
      if (uploadedCoverUrl) {
        try { await removePublicFiles('service-images', [uploadedCoverUrl]); } catch (cleanupError) { console.error('No se pudo limpiar la portada:', cleanupError); }
      }
      setError(saveError?.message || `No se pudo ${isEditing ? 'guardar el proyecto' : 'publicar el proyecto'}.`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#F8F4EF] pb-20 text-[#03002E]">
      <div className="mx-auto max-w-3xl px-4 pt-6 sm:px-6 lg:px-8">
        <button type="button" onClick={onBack} className="mb-6 text-sm font-semibold text-[#C49A00]">← Volver a mi perfil</button>
        <section className="rounded-3xl bg-white p-6 shadow-sm sm:p-9">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C49A00]">Portafolio UNID</p>
          <h1 className="mt-2 text-3xl font-bold">{isEditing ? 'Editar proyecto' : 'Crear proyecto'}</h1>
          <p className="mt-2 text-sm text-slate-500">{isEditing ? 'Actualiza la información de tu proyecto cuando lo necesites.' : 'Comparte un trabajo académico o personal con quienes visitan Kreativa UNID.'}</p>
          <form onSubmit={submit} className="mt-8 space-y-5">
            <label className="block text-sm font-semibold">Título del proyecto<input required maxLength={120} value={form.title} onChange={update('title')} className="mt-2 w-full rounded-xl border border-[#03002E]/20 bg-white px-4 py-3 font-normal text-[#03002E] shadow-sm outline-none placeholder:text-slate-400 focus:border-[#FFC514] focus:ring-2 focus:ring-[#FFC514]/50" placeholder="Ej. Identidad visual para una marca local" /></label>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block text-sm font-semibold">Categoría<select value={form.category} onChange={update('category')} className="mt-2 w-full rounded-xl border border-[#03002E]/20 bg-white px-4 py-3 font-normal text-[#03002E] shadow-sm outline-none focus:border-[#FFC514] focus:ring-2 focus:ring-[#FFC514]/50">{CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></label>
              <label className="block text-sm font-semibold">Etiquetas<span className="mt-1 block text-xs font-normal text-slate-500">Sepáralas con comas.</span><input value={form.tags} onChange={update('tags')} className="mt-2 w-full rounded-xl border border-[#03002E]/20 bg-white px-4 py-3 font-normal text-[#03002E] shadow-sm outline-none placeholder:text-slate-400 focus:border-[#FFC514] focus:ring-2 focus:ring-[#FFC514]/50" placeholder="Branding, editorial" /></label>
            </div>
            <label className="block text-sm font-semibold">Estado del proyecto<select value={form.status} onChange={update('status')} className="mt-2 w-full rounded-xl border border-[#03002E]/20 bg-white px-4 py-3 font-normal text-[#03002E] shadow-sm outline-none focus:border-[#FFC514] focus:ring-2 focus:ring-[#FFC514]/50">{STATUSES.map((status) => <option key={status}>{status}</option>)}</select><span className="mt-1 block text-xs font-normal text-slate-500">Indica en qué etapa se encuentra actualmente.</span></label>
            <label className="block text-sm font-semibold">Descripción<textarea required minLength={20} maxLength={1000} value={form.description} onChange={update('description')} rows={5} className="mt-2 w-full rounded-xl border border-[#03002E]/20 bg-white px-4 py-3 font-normal text-[#03002E] shadow-sm outline-none placeholder:text-slate-400 focus:border-[#FFC514] focus:ring-2 focus:ring-[#FFC514]/50" placeholder="Cuenta qué problema resolviste, qué aprendiste o cuál fue tu proceso." /></label>
            <label className="block text-sm font-semibold">Imagen de portada<span className="mt-1 block text-xs font-normal text-slate-500">{isEditing ? 'Elige una nueva imagen solo si deseas reemplazar la actual.' : 'Sube una imagen JPG, PNG o WEBP de hasta 10 MB.'}</span><input required={!isEditing} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleCoverChange} className="mt-2 block w-full rounded-xl border border-[#03002E]/20 bg-white px-4 py-3 text-sm font-normal text-[#03002E] shadow-sm file:mr-4 file:rounded-lg file:border-0 file:bg-[#FFC514] file:px-4 file:py-2 file:font-semibold file:text-[#03002E]" /></label>
            {(coverPreview || form.coverUrl) && <img src={coverPreview || form.coverUrl} alt="Vista previa de la portada" className="h-48 w-full rounded-2xl object-cover shadow-sm" />}
            <label className="block text-sm font-semibold">Enlace del proyecto <span className="font-normal text-slate-500">(opcional)</span><input type="url" value={form.projectUrl} onChange={update('projectUrl')} className="mt-2 w-full rounded-xl border border-[#03002E]/20 bg-white px-4 py-3 font-normal text-[#03002E] shadow-sm outline-none placeholder:text-slate-400 focus:border-[#FFC514] focus:ring-2 focus:ring-[#FFC514]/50" placeholder="https://behance.net/..." /></label>
            {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
            <button type="submit" disabled={isSaving} className="w-full rounded-xl bg-[#03002E] px-5 py-3 font-bold text-white transition hover:bg-[#17114F] disabled:opacity-60">{isSaving ? (isEditing ? 'Guardando...' : 'Publicando...') : (isEditing ? 'Guardar cambios' : 'Publicar proyecto')}</button>
          </form>
        </section>
      </div>
    </main>
  );
}
