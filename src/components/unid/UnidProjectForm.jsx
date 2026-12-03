import { useEffect, useState } from 'react';
import { createUnidProject, updateUnidProject } from '../../../lib/api/unidProjects';
import { removePublicFiles, uploadFile } from '../../../lib/api/storage';
import { useAuth } from '../../../lib/auth/AuthContext';
import { formatCareerName, UNID_CAREERS } from './unidCatalog';
import { clearDraft, readDraft, writeDraft } from '../../utils/draftStorage';

const STATUSES = ['En proceso', 'Implementando', 'Completado'];
const MAX_IMAGES = 4;
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_LINKS = 8;
const MAX_COLLABORATORS = 8;

function normalizeExternalUrl(value) {
  const trimmed = value?.trim() || '';
  if (!trimmed) return '';
  return /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}
let entryId = 0;

function createEntryId(prefix) {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  entryId += 1;
  return `${prefix}-${Date.now()}-${entryId}`;
}

function normalizeLinks(items = []) {
  return items.map((link) => ({
    id: link.id || createEntryId('link'),
    platform: link.platform || '',
    url: link.url || '',
  }));
}

function normalizeCollaborators(items = []) {
  return items.map((person) => ({
    id: person.id || createEntryId('collaborator'),
    name: person.name || '',
    contactUrl: person.contactUrl || person.contact_url || '',
  }));
}

export default function UnidProjectForm({ onBack, onCreated, onUpdated, project = null }) {
  const { user, profile } = useAuth();
  const isEditing = Boolean(project?.id);
  const draftKey = `unid-project-${isEditing ? `edit:${project.id}` : 'draft'}:${user?.id || 'anonymous'}`;
  const initialForm = {
    title: project?.title || '',
    category: profile?.unid_career?.trim() || project?.career?.trim() || project?.category || UNID_CAREERS[0],
    status: project?.status || STATUSES[0],
    description: project?.description || '',
    coverUrl: project?.image || '',
    projectUrl: project?.projectUrl || '',
    tags: Array.isArray(project?.tags) ? project.tags.join(', ') : '',
  };
  const [form, setForm] = useState(initialForm);
  const initialImages = Array.isArray(project?.images) && project.images.length
    ? project.images.slice(0, MAX_IMAGES)
    : [project?.image].filter(Boolean);
  const [imageFiles, setImageFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [imageUrls, setImageUrls] = useState(initialImages);
  const [links, setLinks] = useState(() => normalizeLinks(project?.links));
  const [collaborators, setCollaborators] = useState(() => normalizeCollaborators(project?.collaborators));
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [isDraftLoaded, setIsDraftLoaded] = useState(false);

  useEffect(() => {
    if (!draftKey) return;
    try {
      const draft = readDraft(draftKey);
      if (draft) {
        if (draft.form) setForm((current) => ({ ...current, ...draft.form }));
        if (Array.isArray(draft.links)) setLinks(normalizeLinks(draft.links));
        if (Array.isArray(draft.collaborators)) setCollaborators(normalizeCollaborators(draft.collaborators));
        if (Array.isArray(draft.imageUrls)) setImageUrls(draft.imageUrls);
      }
    } catch (storageError) {
      console.warn('No se pudo recuperar el borrador del proyecto:', storageError);
    } finally {
      setIsDraftLoaded(true);
    }
  }, [draftKey]);

  useEffect(() => {
    if (!isDraftLoaded) return;
    // Escribir de forma síncrona evita perder la última letra al cambiar de
    // vista antes de que un debounce sea ejecutado.
    writeDraft(draftKey, { form, links, collaborators, imageUrls });
  }, [collaborators, draftKey, form, imageUrls, isDraftLoaded, links]);

  const update = (field) => (event) => {
    setForm((current) => {
      return { ...current, [field]: event.target.value };
    });
  };

  useEffect(() => () => imagePreviews.forEach((preview) => URL.revokeObjectURL(preview)), [imagePreviews]);

  const handleImagesChange = (event) => {
    const selectedFiles = Array.from(event.target.files || []);
    event.target.value = '';
    if (!selectedFiles.length) return;
    const availableSlots = MAX_IMAGES - imageUrls.length - imageFiles.length;
    if (availableSlots <= 0) {
      setError(`Un proyecto puede tener como máximo ${MAX_IMAGES} imágenes.`);
      return;
    }
    const files = selectedFiles.slice(0, availableSlots);
    const invalidType = files.find((file) => !IMAGE_TYPES.includes(file.type));
    if (invalidType) {
      setError('Las imágenes deben ser JPG, PNG o WEBP.');
      return;
    }
    const oversized = files.find((file) => file.size > MAX_IMAGE_SIZE);
    if (oversized) {
      setError('Cada imagen no puede superar 10 MB.');
      return;
    }
    setError(selectedFiles.length > files.length ? `Solo puedes agregar ${MAX_IMAGES} imágenes por proyecto.` : '');
    setImageFiles((current) => [...current, ...files]);
    setImagePreviews((current) => [...current, ...files.map((file) => URL.createObjectURL(file))]);
  };

  const removeExistingImage = (index) => {
    setImageUrls((current) => current.filter((_, itemIndex) => itemIndex !== index));
  };

  const removeNewImage = (index) => {
    setImageFiles((current) => current.filter((_, itemIndex) => itemIndex !== index));
    setImagePreviews((current) => current.filter((_, itemIndex) => itemIndex !== index));
  };

  const updateLink = (id, field) => (event) => {
    const value = event.target.value;
    setLinks((current) => current.map((link) => link.id === id ? { ...link, [field]: value } : link));
  };

  const addLink = () => {
    if (links.length < MAX_LINKS) setLinks((current) => [...current, { id: createEntryId('link'), platform: '', url: '' }]);
  };

  const removeLink = (id) => setLinks((current) => current.filter((link) => link.id !== id));

  const updateCollaborator = (id, field) => (event) => {
    const value = event.target.value;
    setCollaborators((current) => current.map((person) => person.id === id ? { ...person, [field]: value } : person));
  };

  const addCollaborator = () => {
    if (collaborators.length < MAX_COLLABORATORS) setCollaborators((current) => [...current, { id: createEntryId('collaborator'), name: '', contactUrl: '' }]);
  };

  const removeCollaborator = (id) => setCollaborators((current) => current.filter((person) => person.id !== id));

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (form.description.trim().length < 20) {
      setError('Describe el proyecto. Escribe al menos 20 caracteres.');
      return;
    }
    setIsSaving(true);
    let uploadedImageUrls = [];
    try {
      if (!imageUrls.length && !imageFiles.length) {
        throw new Error('Agrega al menos una imagen al proyecto.');
      }
      uploadedImageUrls = await Promise.all(imageFiles.map((file) => uploadFile('service-images', file)));
      const allImageUrls = [...imageUrls, ...uploadedImageUrls].slice(0, MAX_IMAGES);
      const cleanLinks = links.map((link) => ({ platform: link.platform?.trim(), url: normalizeExternalUrl(link.url) })).filter((link) => link.platform && link.url);
      const cleanCollaborators = collaborators.map((person) => ({ name: person.name?.trim(), contactUrl: normalizeExternalUrl(person.contactUrl) })).filter((person) => person.name);
      const savedProject = isEditing ? await updateUnidProject({
        id: project.id,
        ...form,
        projectUrl: normalizeExternalUrl(form.projectUrl),
        coverUrl: allImageUrls[0],
        imageUrls: allImageUrls,
        links: cleanLinks,
        collaborators: cleanCollaborators,
        tags: form.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
      }) : await createUnidProject({
        ...form,
        projectUrl: normalizeExternalUrl(form.projectUrl),
        coverUrl: allImageUrls[0],
        imageUrls: allImageUrls,
        links: cleanLinks,
        collaborators: cleanCollaborators,
        tags: form.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
      });
      clearDraft(draftKey);
      if (isEditing) onUpdated(savedProject);
      else onCreated(savedProject);
    } catch (saveError) {
      if (uploadedImageUrls.length) {
        try { await removePublicFiles('service-images', uploadedImageUrls); } catch (cleanupError) { console.error('No se pudieron limpiar las imágenes:', cleanupError); }
      }
      const errorMessage = /unid_projects_description_check/i.test(saveError?.message || '')
        ? 'Describe el proyecto. Escribe al menos 20 caracteres.'
        : saveError?.message || `No se pudo ${isEditing ? 'guardar el proyecto' : 'publicar el proyecto'}.`;
      setError(errorMessage);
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
              <label className="block text-sm font-semibold">Carrera<span className="mt-1 block text-xs font-normal text-slate-500">Seleccionada automáticamente desde tu perfil UNID.</span><select required value={form.category} onChange={update('category')} className="mt-2 w-full rounded-xl border border-[#03002E]/20 bg-white px-4 py-3 font-normal text-[#03002E] shadow-sm outline-none focus:border-[#FFC514] focus:ring-2 focus:ring-[#FFC514]/50">{UNID_CAREERS.map((career) => <option key={career} value={career}>{formatCareerName(career)}</option>)}</select></label>
              <label className="block text-sm font-semibold">Etiquetas<span className="mt-1 block text-xs font-normal text-slate-500">Sepáralas con comas.</span><input value={form.tags} onChange={update('tags')} className="mt-2 w-full rounded-xl border border-[#03002E]/20 bg-white px-4 py-3 font-normal text-[#03002E] shadow-sm outline-none placeholder:text-slate-400 focus:border-[#FFC514] focus:ring-2 focus:ring-[#FFC514]/50" placeholder="Branding, editorial" /></label>
            </div>
            <label className="block text-sm font-semibold">Estado del proyecto<select value={form.status} onChange={update('status')} className="mt-2 w-full rounded-xl border border-[#03002E]/20 bg-white px-4 py-3 font-normal text-[#03002E] shadow-sm outline-none focus:border-[#FFC514] focus:ring-2 focus:ring-[#FFC514]/50">{STATUSES.map((status) => <option key={status}>{status}</option>)}</select><span className="mt-1 block text-xs font-normal text-slate-500">Indica en qué etapa se encuentra actualmente.</span></label>
            <label className="block text-sm font-semibold">Descripción<textarea required minLength={20} maxLength={1000} value={form.description} onChange={update('description')} rows={5} className="mt-2 w-full rounded-xl border border-[#03002E]/20 bg-white px-4 py-3 font-normal text-[#03002E] shadow-sm outline-none placeholder:text-slate-400 focus:border-[#FFC514] focus:ring-2 focus:ring-[#FFC514]/50" placeholder="Cuenta qué problema resolviste, qué aprendiste o cuál fue tu proceso." /></label>
            <div>
              <label className="block text-sm font-semibold">Imágenes del proyecto<span className="mt-1 block text-xs font-normal text-slate-500">Agrega hasta {MAX_IMAGES} imágenes JPG, PNG o WEBP de máximo 10 MB cada una. La primera será la portada.</span><input required={!isEditing && !imageUrls.length && !imageFiles.length} multiple type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImagesChange} className="mt-2 block w-full rounded-xl border border-[#03002E]/20 bg-white px-4 py-3 text-sm font-normal text-[#03002E] shadow-sm file:mr-4 file:rounded-lg file:border-0 file:bg-[#FFC514] file:px-4 file:py-2 file:font-semibold file:text-[#03002E]" /></label>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {imageUrls.map((url, index) => <div key={`saved-${url}-${index}`} className="group relative aspect-square overflow-hidden rounded-xl border border-[#03002E]/10 bg-slate-50"><img src={url} alt={`Imagen ${index + 1} del proyecto`} className="h-full w-full object-cover" /><button type="button" onClick={() => removeExistingImage(index)} className="absolute right-2 top-2 rounded-full bg-white/95 px-2 py-1 text-sm font-bold text-red-600 shadow">×</button>{index === 0 && <span className="absolute bottom-2 left-2 rounded-full bg-[#03002E]/85 px-2 py-1 text-[10px] font-bold text-white">Portada</span>}</div>)}
                {imagePreviews.map((preview, index) => <div key={preview} className="group relative aspect-square overflow-hidden rounded-xl border border-[#FFC514]/60 bg-slate-50"><img src={preview} alt={`Nueva imagen ${imageUrls.length + index + 1} del proyecto`} className="h-full w-full object-cover" /><button type="button" onClick={() => removeNewImage(index)} className="absolute right-2 top-2 rounded-full bg-white/95 px-2 py-1 text-sm font-bold text-red-600 shadow">×</button>{imageUrls.length === 0 && index === 0 && <span className="absolute bottom-2 left-2 rounded-full bg-[#03002E]/85 px-2 py-1 text-[10px] font-bold text-white">Portada</span>}</div>)}
              </div>
              <p className="mt-2 text-xs text-slate-500">{imageUrls.length + imageFiles.length}/{MAX_IMAGES} imágenes seleccionadas.</p>
            </div>
            <label className="block text-sm font-semibold">Enlace del proyecto <span className="font-normal text-slate-500">(opcional)</span><input type="text" inputMode="url" value={form.projectUrl} onChange={update('projectUrl')} className="mt-2 w-full rounded-xl border border-[#03002E]/20 bg-white px-4 py-3 font-normal text-[#03002E] shadow-sm outline-none placeholder:text-slate-400 focus:border-[#FFC514] focus:ring-2 focus:ring-[#FFC514]/50" placeholder="https://behance.net/..." /></label>
            <section className="rounded-2xl border border-[#D7E6F2] bg-[#F8FBFE] p-5">
              <div className="flex items-center justify-between gap-4"><div><h2 className="text-lg font-bold">Enlaces</h2><p className="mt-1 text-xs font-normal text-slate-500">Agrega enlaces relacionados con este proyecto.</p></div><button type="button" onClick={addLink} disabled={links.length >= MAX_LINKS} className="text-sm font-bold text-[#C49A00] disabled:opacity-40">+ Agregar enlace</button></div>
              {links.length > 0 && <div className="mt-4 space-y-3">{links.map((link, index) => <div key={link.id} className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"><input value={link.platform || ''} onChange={updateLink(link.id, 'platform')} className="w-full rounded-xl border border-[#D0DFEC] bg-white px-4 py-3 text-sm text-[#03002E] outline-none focus:border-[#FFC514]" placeholder="Behance, GitHub..." aria-label={`Nombre del enlace ${index + 1}`} /><input type="text" inputMode="url" value={link.url || ''} onChange={updateLink(link.id, 'url')} className="w-full rounded-xl border border-[#D0DFEC] bg-white px-4 py-3 text-sm text-[#03002E] outline-none focus:border-[#FFC514]" placeholder="https://..." aria-label={`URL del enlace ${index + 1}`} /><button type="button" onClick={() => removeLink(link.id)} className="px-2 text-xl font-bold text-red-500" aria-label={`Eliminar enlace ${index + 1}`}>×</button></div>)}</div>}
            </section>
            <section className="rounded-2xl border border-[#D7E6F2] bg-[#F8FBFE] p-5">
              <div className="flex items-center justify-between gap-4"><div><h2 className="text-lg font-bold">Personas que trabajaron en el proyecto</h2><p className="mt-1 text-xs font-normal text-slate-500">Agrega colaboradores y un contacto opcional.</p></div><button type="button" onClick={addCollaborator} disabled={collaborators.length >= MAX_COLLABORATORS} className="text-sm font-bold text-[#C49A00] disabled:opacity-40">+ Agregar persona</button></div>
              {collaborators.length > 0 && <div className="mt-4 space-y-3">{collaborators.map((person, index) => <div key={person.id} className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"><input required value={person.name || ''} onChange={updateCollaborator(person.id, 'name')} className="w-full rounded-xl border border-[#D0DFEC] bg-white px-4 py-3 text-sm text-[#03002E] outline-none focus:border-[#FFC514]" placeholder="Nombre del colaborador" aria-label={`Nombre del colaborador ${index + 1}`} /><input type="text" inputMode="url" value={person.contactUrl || ''} onChange={updateCollaborator(person.id, 'contactUrl')} className="w-full rounded-xl border border-[#D0DFEC] bg-white px-4 py-3 text-sm text-[#03002E] outline-none focus:border-[#FFC514]" placeholder="Enlace de contacto (opcional)" aria-label={`Contacto del colaborador ${index + 1}`} /><button type="button" onClick={() => removeCollaborator(person.id)} className="px-2 text-xl font-bold text-red-500" aria-label={`Eliminar colaborador ${index + 1}`}>×</button></div>)}</div>}
            </section>
            {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
            <button type="submit" disabled={isSaving} className="w-full rounded-xl bg-[#03002E] px-5 py-3 font-bold text-white transition hover:bg-[#17114F] disabled:opacity-60">{isSaving ? (isEditing ? 'Guardando...' : 'Publicando...') : (isEditing ? 'Guardar cambios' : 'Publicar proyecto')}</button>
          </form>
        </section>
      </div>
    </main>
  );
}
