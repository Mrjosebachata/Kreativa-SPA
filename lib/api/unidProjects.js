import { supabase } from '../supabaseClient';

function normalizeExternalUrl(value) {
  const trimmed = value?.trim() || '';
  if (!trimmed) return '';
  return /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function normalizeProject(row) {
  const owner = row?.profiles || row?.profile || {};
  const extraImages = (row?.unid_project_images || [])
    .slice()
    .sort((a, b) => (a.display_order || 0) - (b.display_order || 0))
    .map((item) => item.image_url)
    .filter(Boolean);
  const images = [row?.cover_url || row?.image || '', ...extraImages].filter(Boolean).slice(0, 4);
  const links = (row?.unid_project_links || []).slice().sort((a, b) => (a.display_order || 0) - (b.display_order || 0)).map((link) => ({ ...link, url: normalizeExternalUrl(link.url) }));
  const collaborators = (row?.unid_project_collaborators || []).slice().sort((a, b) => (a.display_order || 0) - (b.display_order || 0)).map((person) => ({ ...person, contact_url: normalizeExternalUrl(person.contact_url) }));
  return {
    id: row?.id,
    studentId: row?.student_id,
    title: row?.title || 'Proyecto sin título',
    author: owner.full_name || row?.author || 'Estudiante UNID',
    avatarUrl: owner.avatar_url || row?.avatar_url || '',
    career: owner.unid_career || row?.career || '',
    quarter: owner.unid_quarter || row?.quarter || null,
    category: row?.category || 'Otros',
    status: row?.status || 'En proceso',
    tags: Array.isArray(row?.tags) ? row.tags : [],
    image: images[0] || '',
    images,
    links,
    collaborators,
    description: row?.description || '',
    projectUrl: normalizeExternalUrl(row?.project_url),
  };
}

export async function fetchUnidProjects() {
  if (!supabase) return null;

  const selectWithStatus = 'id, student_id, title, category, status, tags, cover_url, description, project_url, unid_project_images(image_url, display_order), unid_project_links(platform, url, display_order), unid_project_collaborators(name, contact_url, display_order), profiles(full_name, avatar_url, unid_career, unid_quarter)';
  const selectWithoutMetadata = 'id, student_id, title, category, status, tags, cover_url, description, project_url, profiles(full_name, avatar_url, unid_career, unid_quarter)';
  const selectLegacy = 'id, student_id, title, category, tags, cover_url, description, project_url, unid_project_images(image_url, display_order), unid_project_links(platform, url, display_order), unid_project_collaborators(name, contact_url, display_order), profiles(full_name, avatar_url, unid_career, unid_quarter)';
  const selectLegacyWithoutMetadata = 'id, student_id, title, category, tags, cover_url, description, project_url, profiles(full_name, avatar_url, unid_career, unid_quarter)';
  let { data, error } = await supabase
    .from('unid_projects')
    .select(selectWithStatus)
    .eq('is_published', true)
    .order('created_at', { ascending: false });

  // Mantiene visibles los proyectos existentes si las tablas nuevas todavía no
  // están disponibles en el proyecto de Supabase usado por el despliegue.
  if (error && /(unid_project_images|unid_project_links|unid_project_collaborators|relationship|schema cache)/i.test(error.message || '')) {
    const fallbackResponse = await supabase
      .from('unid_projects')
      .select(selectWithoutMetadata)
      .eq('is_published', true)
      .order('created_at', { ascending: false });
    data = fallbackResponse.data;
    error = fallbackResponse.error;
  }

  // Mantiene visibles los proyectos existentes mientras el administrador aplica
  // la migración que agrega la columna status.
  if (error && /status|column/i.test(error.message || '')) {
    const legacyResponse = await supabase
      .from('unid_projects')
      .select(error.message && /(unid_project_images|unid_project_links|unid_project_collaborators|relationship|schema cache)/i.test(error.message) ? selectLegacyWithoutMetadata : selectLegacy)
      .eq('is_published', true)
      .order('created_at', { ascending: false });
    data = legacyResponse.data;
    error = legacyResponse.error;
  }

  if (error) throw error;
  return (data || []).map(normalizeProject);
}

async function saveProjectMetadata(projectId, links = [], collaborators = [], replace = false) {
  if (replace) {
    const { error: deleteLinksError } = await supabase.from('unid_project_links').delete().eq('project_id', projectId);
    if (deleteLinksError) throw deleteLinksError;
    const { error: deleteCollaboratorsError } = await supabase.from('unid_project_collaborators').delete().eq('project_id', projectId);
    if (deleteCollaboratorsError) throw deleteCollaboratorsError;
  }

  const linkRows = links.slice(0, 8).map((link, index) => ({ project_id: projectId, platform: link.platform.trim(), url: link.url.trim(), display_order: index + 1 }));
  const collaboratorRows = collaborators.slice(0, 8).map((person, index) => ({ project_id: projectId, name: person.name.trim(), contact_url: person.contactUrl?.trim() || null, display_order: index + 1 }));
  if (linkRows.length) {
    const { error } = await supabase.from('unid_project_links').insert(linkRows);
    if (error) throw error;
  }
  if (collaboratorRows.length) {
    const { error } = await supabase.from('unid_project_collaborators').insert(collaboratorRows);
    if (error) throw error;
  }
  return { links: linkRows, collaborators: collaboratorRows };
}

export async function createUnidProject({ title, category, status, tags, coverUrl, imageUrls = [], links = [], collaborators = [], description, projectUrl }) {
  if (!supabase) {
    return normalizeProject({
      id: `local-${Date.now()}`,
      title,
      category,
      status,
      tags,
      cover_url: coverUrl,
      unid_project_images: imageUrls.slice(1, 4).map((image_url, index) => ({ image_url, display_order: index + 2 })),
      unid_project_links: links.map((link, index) => ({ platform: link.platform, url: link.url, display_order: index + 1 })),
      unid_project_collaborators: collaborators.map((person, index) => ({ name: person.name, contact_url: person.contactUrl || '', display_order: index + 1 })),
      description,
      project_url: projectUrl,
      author: 'Tu proyecto UNID',
      career: category,
    });
  }

  const { data, error } = await supabase.rpc('create_unid_project', {
    p_title: title.trim(),
    p_category: category,
    p_status: status,
    p_tags: tags,
    p_cover_url: coverUrl.trim(),
    p_description: description.trim(),
    p_project_url: projectUrl.trim() || null,
  });

  if (error) throw error;
  const project = Array.isArray(data) ? data[0] : data;
  const extras = imageUrls.slice(1, 4).map((image_url, index) => ({ project_id: project.id, image_url, display_order: index + 2 }));
  if (extras.length) {
    const { error: imagesError } = await supabase.from('unid_project_images').insert(extras);
    if (imagesError) throw imagesError;
  }
  const metadata = await saveProjectMetadata(project.id, links, collaborators);
  return normalizeProject({ ...project, career: category, unid_project_images: extras, unid_project_links: metadata.links, unid_project_collaborators: metadata.collaborators });
}

export async function updateUnidProject({ id, title, category, status, tags, coverUrl, imageUrls = [], links = [], collaborators = [], description, projectUrl }) {
  if (!supabase) {
    return normalizeProject({
      id,
      title,
      category,
      status,
      tags,
      cover_url: coverUrl,
      unid_project_images: imageUrls.slice(1, 4).map((image_url, index) => ({ image_url, display_order: index + 2 })),
      unid_project_links: links.map((link, index) => ({ platform: link.platform, url: link.url, display_order: index + 1 })),
      unid_project_collaborators: collaborators.map((person, index) => ({ name: person.name, contact_url: person.contactUrl || '', display_order: index + 1 })),
      description,
      project_url: projectUrl,
      career: category,
    });
  }

  const { data, error } = await supabase.rpc('update_unid_project', {
    p_id: id,
    p_title: title.trim(),
    p_category: category,
    p_status: status,
    p_tags: tags,
    p_cover_url: coverUrl.trim(),
    p_description: description.trim(),
    p_project_url: projectUrl.trim() || null,
  });

  if (error) throw error;
  const project = Array.isArray(data) ? data[0] : data;
  const { error: deleteError } = await supabase.from('unid_project_images').delete().eq('project_id', id);
  if (deleteError) throw deleteError;
  const extras = imageUrls.slice(1, 4).map((image_url, index) => ({ project_id: id, image_url, display_order: index + 2 }));
  if (extras.length) {
    const { error: imagesError } = await supabase.from('unid_project_images').insert(extras);
    if (imagesError) throw imagesError;
  }
  const metadata = await saveProjectMetadata(id, links, collaborators, true);
  return normalizeProject({ ...project, career: category, unid_project_images: extras, unid_project_links: metadata.links, unid_project_collaborators: metadata.collaborators });
}

export async function deleteUnidProject(id) {
  if (!id) throw new Error('No se encontró el proyecto que quieres eliminar.');
  if (!supabase) return id;

  const { error } = await supabase.rpc('delete_unid_project', { p_id: id });
  if (error) throw error;
  return id;
}

export async function fetchPublicUnidProfile(studentId) {
  if (!studentId) return null;

  if (!supabase) {
    return {
      id: studentId,
      name: 'Estudiante UNID',
      avatarUrl: '',
      fullBio: '',
      skills: [],
      portfolioUrls: [],
      contactLinks: [],
      career: '',
      quarter: null,
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, full_name, avatar_url, contact_links, unid_career, unid_quarter')
    .eq('id', studentId)
    .maybeSingle();

  if (profileError) throw profileError;
  if (!profile) return null;

  const { data: creative, error: creativeError } = await supabase
    .from('freelancer_profiles')
    .select(`
      full_bio,
      freelancer_skills ( skills ( name ) ),
      portfolio_images ( image_url, display_order )
    `)
    .eq('profile_id', studentId)
    .maybeSingle();

  if (creativeError) throw creativeError;

  return {
    id: profile.id,
    name: profile.full_name || 'Estudiante UNID',
    avatarUrl: profile.avatar_url || '',
    fullBio: creative?.full_bio || '',
    skills: (creative?.freelancer_skills || [])
      .map((item) => item.skills?.name)
      .filter(Boolean),
    portfolioUrls: (creative?.portfolio_images || [])
      .slice()
      .sort((a, b) => a.display_order - b.display_order)
      .map((item) => item.image_url),
    contactLinks: Array.isArray(profile.contact_links)
      ? profile.contact_links
          .map((link) => ({
            ...link,
            platform: link.platform || link.label || '',
            url: normalizeExternalUrl(link.url),
          }))
          .filter((link) => link.platform && link.url)
      : [],
    career: profile.unid_career || '',
    quarter: profile.unid_quarter || null,
  };
}
