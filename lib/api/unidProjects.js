import { supabase } from '../supabaseClient';

function normalizeProject(row) {
  const owner = row?.profiles || row?.profile || {};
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
    image: row?.cover_url || row?.image || '',
    description: row?.description || '',
    projectUrl: row?.project_url || '',
  };
}

export async function fetchUnidProjects() {
  if (!supabase) return null;

  const selectWithStatus = 'id, student_id, title, category, status, tags, cover_url, description, project_url, profiles(full_name, avatar_url, unid_career, unid_quarter)';
  const selectLegacy = 'id, student_id, title, category, tags, cover_url, description, project_url, profiles(full_name, avatar_url, unid_career, unid_quarter)';
  let { data, error } = await supabase
    .from('unid_projects')
    .select(selectWithStatus)
    .eq('is_published', true)
    .order('created_at', { ascending: false });

  // Mantiene visibles los proyectos existentes mientras el administrador aplica
  // la migración que agrega la columna status.
  if (error && /status|column/i.test(error.message || '')) {
    const legacyResponse = await supabase
      .from('unid_projects')
      .select(selectLegacy)
      .eq('is_published', true)
      .order('created_at', { ascending: false });
    data = legacyResponse.data;
    error = legacyResponse.error;
  }

  if (error) throw error;
  return (data || []).map(normalizeProject);
}

export async function createUnidProject({ title, category, status, tags, coverUrl, description, projectUrl }) {
  if (!supabase) {
    return normalizeProject({
      id: `local-${Date.now()}`,
      title,
      category,
      status,
      tags,
      cover_url: coverUrl,
      description,
      project_url: projectUrl,
      author: 'Tu proyecto UNID',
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
  return normalizeProject(Array.isArray(data) ? data[0] : data);
}

export async function updateUnidProject({ id, title, category, status, tags, coverUrl, description, projectUrl }) {
  if (!supabase) {
    return normalizeProject({
      id,
      title,
      category,
      status,
      tags,
      cover_url: coverUrl,
      description,
      project_url: projectUrl,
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
  return normalizeProject(Array.isArray(data) ? data[0] : data);
}
