import { useEffect, useState } from 'react';
import { fetchCreativeProfile } from '../../../lib/api/creativeProfile';
import { deleteUnidProject } from '../../../lib/api/unidProjects';
import UnidStudentPortfolio from './UnidStudentPortfolio';
import { formatCareerName } from './unidCatalog';

export default function UnidProfilePage({ profile, user, projects, onBack, onEditProject, onDeleteProject, onCreateProject }) {
  const displayName = profile?.full_name || user?.user_metadata?.full_name || 'Estudiante UNID';
  const initial = displayName.charAt(0).toUpperCase();
  const [creativeProfile, setCreativeProfile] = useState(null);
  const [activeTab, setActiveTab] = useState('about');
  const [isLoading, setIsLoading] = useState(true);
  const [projectToDelete, setProjectToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    let mounted = true;
    fetchCreativeProfile(user?.id)
      .then((data) => mounted && setCreativeProfile(data))
      .catch((error) => console.error('Error cargando el perfil UNID:', error))
      .finally(() => mounted && setIsLoading(false));
    return () => { mounted = false; };
  }, [user?.id]);

  const avatarUrl = creativeProfile?.avatarUrl || profile?.avatar_url;
  const skills = creativeProfile?.skills || [];
  const contactLinks = creativeProfile?.contactLinks || [];
  const portfolioUrls = creativeProfile?.portfolioUrls || [];
  const career = profile?.unid_career || 'Carrera no especificada';
  const academicLevel = profile?.unid_quarter ? `${profile.unid_quarter}° cuatrimestre` : 'Nivel académico no especificado';
  const studentProjects = projects.filter((project) =>
    project.studentId === user?.id || project.author?.toLowerCase().includes(displayName.toLowerCase())
  );
  const handleDelete = async () => {
    if (!projectToDelete || isDeleting) return;
    setIsDeleting(true);
    setDeleteError('');
    try {
      await deleteUnidProject(projectToDelete.id);
      onDeleteProject?.(projectToDelete.id);
      setProjectToDelete(null);
    } catch (error) {
      setDeleteError(error.message || 'No se pudo eliminar el proyecto.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#EAF3FB] pb-20 text-[#03002E]">
      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
        <button type="button" onClick={onBack} className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-[#C49A00] hover:text-[#03002E]">← Volver al espacio UNID</button>

        <section className="relative overflow-visible">
          <div className="relative h-64 w-full overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#03002E] via-[#17114F] to-[#C49A00] shadow-lg sm:h-80" aria-label="Banner institucional de UNID">
            <div className="absolute -right-20 -top-28 h-80 w-80 rounded-full bg-[#FFC514]/20 blur-2xl" />
            <div className="absolute -bottom-40 left-1/3 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
            <div className="absolute inset-0 bg-[linear-gradient(120deg,transparent_0%,rgba(255,197,20,0.12)_48%,transparent_49%)]" />
            <div className="absolute right-4 top-1/2 -translate-y-1/2 rounded-2xl bg-white/95 px-3 py-2 shadow-xl sm:right-8 sm:px-5 sm:py-3">
              <img src="/unid/unid-logo.png" alt="UNID" className="h-12 w-auto object-contain sm:h-20" />
            </div>
          </div>
          <div className="relative -mt-16 flex flex-col gap-5 px-6 sm:-mt-20 sm:flex-row sm:items-end sm:px-12">
            {avatarUrl ? <img src={avatarUrl} alt={`Foto de ${displayName}`} className="h-32 w-32 rounded-3xl border-4 border-[#F8F4EF] object-cover shadow-xl sm:h-40 sm:w-40" /> : <div className="flex h-32 w-32 items-center justify-center rounded-3xl border-4 border-[#F8F4EF] bg-[#FFC514] text-6xl font-bold text-[#03002E] shadow-xl sm:h-40 sm:w-40">{initial}</div>}
            <div className="min-w-0 flex-1 pb-2">
              <h1 className="truncate text-4xl font-bold text-[#03002E] sm:text-5xl">{displayName}</h1>
              <p className="mt-1 text-lg font-semibold text-[#C49A00]">Estudiante UNID</p>
            </div>
          </div>
        </section>

        <nav className="mt-10 flex gap-8 border-b border-[#C49A00]/40" aria-label="Secciones del perfil">
          <button type="button" onClick={() => setActiveTab('about')} className={`border-b-4 px-1 pb-4 text-lg font-bold ${activeTab === 'about' ? 'border-[#FFC514] text-[#C49A00]' : 'border-transparent text-slate-400'}`}>Acerca de</button>
          <button type="button" onClick={() => setActiveTab('projects')} className={`border-b-4 px-1 pb-4 text-lg font-bold ${activeTab === 'projects' ? 'border-[#FFC514] text-[#C49A00]' : 'border-transparent text-slate-400'}`}>Proyectos</button>
        </nav>

        {activeTab === 'about' ? (
          <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)]">
            <section className="rounded-3xl bg-[#03002E] p-7 text-[#F8F4EF] shadow-lg sm:p-9">
              <h2 className="text-3xl font-bold">Información</h2>
              <p className="mt-8 whitespace-pre-line text-lg leading-relaxed text-[#E4E2F3]">{creativeProfile?.fullBio || 'Este estudiante todavía no ha agregado una descripción de su perfil.'}</p>
              <div className="mt-8 border-t border-[#FFC514]/30 pt-7 text-lg leading-relaxed text-[#E4E2F3]">
                <p><strong className="font-bold text-[#FFC514]">Carrera:</strong> {formatCareerName(career)}</p>
                <p className="mt-2"><strong className="font-bold text-[#FFC514]">Nivel académico:</strong> {academicLevel}</p>
                <p className="mt-2"><strong className="font-bold text-[#FFC514]">Proyectos publicados:</strong> {studentProjects.length}</p>
              </div>
              <div className="mt-10 border-t border-[#FFC514]/30 pt-7">
                <h3 className="text-lg font-bold uppercase tracking-wide text-[#FFC514]">Habilidades</h3>
                <div className="mt-4 flex flex-wrap gap-2">{skills.length ? skills.map((skill) => <span key={skill} className="rounded-full bg-[#FFC514] px-3 py-1.5 text-sm font-bold text-[#03002E]">{skill}</span>) : <span className="text-[#B8B5C8]">Aún no hay habilidades agregadas.</span>}</div>
              </div>
              <div className="mt-10 border-t border-[#FFC514]/30 pt-7">
                <h3 className="text-lg font-bold uppercase tracking-wide text-[#FFC514]">Contacto y redes</h3>
                <p className="mt-4 break-words text-sm text-[#E4E2F3]">{user?.email || profile?.email}</p>
                {contactLinks.length > 0 && <div className="mt-4 space-y-2">{contactLinks.map((link, index) => <a key={`${link.platform}-${index}`} href={link.url} target="_blank" rel="noreferrer" className="block break-words text-sm font-semibold text-[#FFC514] hover:underline">{link.platform}</a>)}</div>}
              </div>
            </section>
            <section className="rounded-3xl bg-[#03002E] p-7 text-[#F8F4EF] shadow-lg sm:p-9">
              <h2 className="mb-5 text-3xl font-bold">Portafolio</h2>
              {isLoading ? <p className="text-[#B8B5C8]">Cargando portafolio...</p> : <UnidStudentPortfolio images={portfolioUrls} studentName={displayName} showHeading={false} />}
            </section>
          </div>
        ) : (
          <section className="mt-8">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C49A00]">Portafolio</p>
                <h2 className="mt-2 text-3xl font-bold text-[#03002E]">Proyectos de {displayName}</h2>
              </div>
              <button type="button" onClick={onCreateProject} className="rounded-full bg-[#FFC514] px-5 py-2.5 text-sm font-bold text-[#03002E] transition hover:bg-[#FFD64D]">+ Crear proyecto</button>
            </div>
            {studentProjects.length ? (
              <div className="unid-project-grid">
                {studentProjects.map((project, index) => (
                  <article key={project.id} className="unid-project-grid-item animate-fade-in overflow-hidden rounded-[1.35rem] border border-[#E7E1D9] bg-white text-left shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#F0D36B] hover:shadow-[0_12px_40px_rgba(3,0,46,0.14)]" style={{ animationDelay: `${Math.min(index * 60, 600)}ms` }}>
                    <div className="relative overflow-hidden bg-slate-100">
                      <img src={project.image} alt={project.title} loading="lazy" className="unid-project-image block transition-transform duration-500 ease-out hover:scale-105" />
                    </div>
                    <div className="p-4">
                      <p className="truncate text-sm text-[#6E6A78]">{project.category || 'Proyecto UNID'}</p>
                      <h3 className="mt-2 line-clamp-2 break-words text-base font-semibold leading-snug text-[#03002E]">{project.title}</h3>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {(project.tags || []).map((tag) => <span key={tag} className="break-words rounded-full bg-[#F0EFF7] px-3 py-1.5 text-xs text-[#403D5D]">{tag}</span>)}
                      </div>
                      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#E7E1D9] pt-4">
                        {project.projectUrl && <a href={project.projectUrl} target="_blank" rel="noreferrer" className="mr-auto text-xs font-bold text-[#496B8D] hover:underline">Ver proyecto ↗</a>}
                        <button type="button" onClick={() => onEditProject?.(project)} className="rounded-full border border-[#03002E]/20 px-3 py-1.5 text-xs font-bold text-[#03002E] transition hover:border-[#FFC514] hover:bg-[#FFF1B8]">Editar</button>
                        <button type="button" onClick={() => { setDeleteError(''); setProjectToDelete(project); }} title="Eliminar proyecto" className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-red-200 text-red-500 transition hover:bg-red-50" aria-label={`Eliminar proyecto ${project.title}`}>
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4" aria-hidden="true"><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v5M14 11v5" /></svg>
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : <p className="rounded-2xl bg-white px-6 py-20 text-center text-sm text-[#817A74]">Este estudiante todavía no ha publicado proyectos.</p>}
          </section>
        )}
      </div>
      {projectToDelete && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#03002E]/70 px-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !isDeleting) setProjectToDelete(null); }}><div role="dialog" aria-modal="true" aria-labelledby="delete-project-title" className="w-full max-w-md rounded-3xl border border-[#FFC514]/50 bg-[#03002E] p-7 text-[#F8F4EF] shadow-2xl"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FFC514] text-[#03002E]"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-7 w-7" aria-hidden="true"><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v5M14 11v5" /></svg></div><h2 id="delete-project-title" className="mt-5 text-center text-2xl font-bold">¿Eliminar proyecto?</h2><p className="mt-3 text-center leading-6 text-[#D8D5E7]">Se eliminará <strong className="text-[#FFC514]">{projectToDelete.title}</strong> y toda la información relacionada de tu apartado UNID. Esta acción no se puede deshacer.</p>{deleteError && <p role="alert" className="mt-4 rounded-xl bg-red-500/20 p-3 text-sm text-red-100">{deleteError}</p>}<div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"><button type="button" disabled={isDeleting} onClick={() => setProjectToDelete(null)} className="rounded-full border border-white/30 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-white/10 disabled:opacity-50">Cancelar</button><button type="button" disabled={isDeleting} onClick={handleDelete} className="rounded-full bg-[#FFC514] px-5 py-2.5 text-sm font-bold text-[#03002E] transition hover:bg-[#FFD64D] disabled:cursor-wait disabled:opacity-60">{isDeleting ? 'Eliminando...' : 'Sí, eliminar proyecto'}</button></div></div></div>}
    </main>
  );
}

