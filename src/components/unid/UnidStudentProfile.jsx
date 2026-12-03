import { useEffect, useState } from 'react';
import UnidProjectCard from './UnidProjectCard';
import UnidStudentPortfolio from './UnidStudentPortfolio';
import { fetchPublicUnidProfile } from '../../../lib/api/unidProjects';
import { formatCareerName } from './unidCatalog';
import { canStartUnidMessage } from '../../../lib/api/unidMessaging';

function displayLinkName(platform = '') {
  return platform.charAt(0).toUpperCase() + platform.slice(1);
}

export default function UnidStudentProfile({ project, projects, onBack, onOpenProject, canMessage, onSendMessage }) {
  const [activeTab, setActiveTab] = useState('about');
  const [studentProfile, setStudentProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [canStartMessage, setCanStartMessage] = useState(false);

  useEffect(() => {
    if (!canMessage) { setCanStartMessage(false); return undefined; }
    let active = true;
    canStartUnidMessage(project.studentId)
      .then((allowed) => { if (active) setCanStartMessage(allowed); })
      .catch(() => { if (active) setCanStartMessage(false); });
    return () => { active = false; };
  }, [canMessage, project.studentId]);

  useEffect(() => {
    let mounted = true;
    setIsLoading(true);
    fetchPublicUnidProfile(project.studentId)
      .then((data) => mounted && setStudentProfile(data))
      .catch((error) => console.error('Error cargando el perfil público UNID:', error))
      .finally(() => mounted && setIsLoading(false));

    return () => { mounted = false; };
  }, [project.studentId]);

  const student = {
    name: studentProfile?.name || project.author || 'Estudiante UNID',
    avatarUrl: studentProfile?.avatarUrl || project.avatarUrl || '',
    bio: studentProfile?.fullBio || 'Este estudiante todavía no ha agregado una descripción.',
    skills: studentProfile?.skills || project.tags || [],
    portfolioUrls: studentProfile?.portfolioUrls || [],
    contactLinks: studentProfile?.contactLinks || [],
    career: studentProfile?.career || project.career || '',
    quarter: studentProfile?.quarter || project.quarter || null,
  };
  const studentProjects = projects.filter((item) => item.studentId === project.studentId);

  return (
    <main className="min-h-screen bg-[#EAF3FB] pb-16 text-[#03002E]">
      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
        <button type="button" onClick={onBack} className="mb-6 inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium text-[#C49A00] transition hover:bg-white hover:text-[#03002E]">
          <span aria-hidden="true">←</span> Volver
        </button>

        <section className="overflow-hidden rounded-3xl border border-[#F0D36B] bg-white shadow-xl">
          <div className="relative h-48 overflow-hidden bg-gradient-to-br from-[#03002E] via-[#17114F] to-[#C49A00] sm:h-64">
            <div className="absolute -right-20 -top-28 h-80 w-80 rounded-full bg-[#FFC514]/20 blur-3xl" />
            <div className="absolute inset-0 bg-[linear-gradient(120deg,transparent_0%,rgba(255,197,20,0.2)_48%,transparent_49%)]" />
            <img src="/unid/unid-logo.png" alt="UNID" className="absolute right-5 top-5 h-12 rounded-xl bg-white/95 px-2 py-1 object-contain shadow-lg sm:right-8 sm:top-8 sm:h-16" />
          </div>
          <div className="relative px-5 pb-6 sm:px-8 sm:pb-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
              {student.avatarUrl ? <img src={student.avatarUrl} alt={`Foto de ${student.name}`} className="-mt-16 h-28 w-28 shrink-0 rounded-3xl border-4 border-white object-cover shadow-xl sm:-mt-20 sm:h-36 sm:w-36" /> : <div className="-mt-16 flex h-28 w-28 shrink-0 items-center justify-center rounded-3xl border-4 border-white bg-[#03002E] text-4xl font-bold text-[#FFC514] shadow-xl sm:-mt-20 sm:h-36 sm:w-36">{student.name.charAt(0).toUpperCase()}</div>}
              <div className="min-w-0 pb-1">
                <h1 className="truncate text-3xl font-bold tracking-tight text-[#03002E] sm:text-5xl">{student.name}</h1>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-sm sm:text-base"><span className="inline-flex items-center gap-2 font-semibold text-[#C49A00]"><span className="h-2.5 w-2.5 rounded-full bg-[#FFC514]" />Estudiante UNID</span>{student.career && <span className="text-[#817A74]">{formatCareerName(student.career)}</span>}</div>
                {canStartMessage && <button type="button" onClick={() => onSendMessage(project.studentId)}
                  className="mt-4 rounded-full bg-[#FFC514] px-5 py-2.5 text-sm font-bold text-[#03002E] hover:bg-[#FFD64D]">
                  Enviar mensaje
                </button>}
              </div>
            </div>
          </div>
        </section>

        <nav className="mt-5 overflow-x-auto border-b border-[#F0D36B]" aria-label="Vistas del perfil UNID">
          <div className="flex min-w-max gap-8">
            {[['about', 'Acerca de'], ['projects', 'Proyectos']].map(([id, label]) => <button key={id} type="button" onClick={() => setActiveTab(id)} className={`border-b-2 px-1 py-4 text-sm font-bold transition ${activeTab === id ? 'border-[#FFC514] text-[#C49A00]' : 'border-transparent text-[#8C8790] hover:text-[#03002E]'}`} aria-current={activeTab === id ? 'page' : undefined}>{label}</button>)}
          </div>
        </nav>

        <section className="mt-8">
          {activeTab === 'about' && (
            <div className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)]">
              <section className="rounded-3xl bg-[#03002E] p-7 text-[#F8F4EF] shadow-lg sm:p-9">
                <h2 className="text-3xl font-bold text-[#FFC514]">Información</h2>
                <p className="mt-8 whitespace-pre-line text-lg leading-relaxed text-[#E4E2F3]">{student.bio}</p>
                <div className="mt-10 border-t border-[#FFC514]/30 pt-7">
                  <h3 className="text-lg font-bold uppercase tracking-wide text-[#FFC514]">Habilidades</h3>
                  <div className="mt-4 flex flex-wrap gap-2">{student.skills.length ? student.skills.map((skill) => <span key={skill} className="rounded-full bg-[#FFC514] px-3 py-1.5 text-sm font-bold text-[#03002E]">{skill}</span>) : <span className="text-[#B8B5C8]">Aún no hay habilidades agregadas.</span>}</div>
                </div>
                <div className="mt-10 border-t border-[#FFC514]/30 pt-7">
                  <h3 className="text-lg font-bold uppercase tracking-wide text-[#FFC514]">Información académica</h3>
                  <div className="mt-4 space-y-2 text-sm text-[#E4E2F3]"><p><strong className="text-white">Carrera:</strong> {student.career ? formatCareerName(student.career) : 'No especificada'}</p><p><strong className="text-white">Nivel:</strong> {student.quarter ? (String(student.quarter) === 'Maestría' ? 'Maestría' : `${student.quarter}º cuatrimestre`) : 'No especificado'}</p><p><strong className="text-white">Proyectos publicados:</strong> {studentProjects.length}</p></div>
                </div>
                {student.contactLinks.length > 0 && <div className="mt-10 border-t border-[#FFC514]/30 pt-7"><h3 className="text-lg font-bold uppercase tracking-wide text-[#FFC514]">Contacto y redes</h3><div className="mt-4 flex flex-wrap gap-3">{student.contactLinks.map((link) => <a key={`${link.platform}-${link.url}`} href={link.url} target="_blank" rel="noreferrer" className="font-semibold text-[#FFC514] underline-offset-4 hover:underline">{displayLinkName(link.platform)} ↗</a>)}</div></div>}
              </section>

              <section className="rounded-3xl bg-[#03002E] p-7 text-[#F8F4EF] shadow-lg sm:p-9">
                <h2 className="mb-5 text-3xl font-bold text-[#FFC514]">Portafolio</h2>
                {isLoading ? <p className="text-[#B8B5C8]">Cargando portafolio...</p> : <UnidStudentPortfolio images={student.portfolioUrls} studentName={student.name} showHeading={false} />}
              </section>
            </div>
          )}

          {activeTab === 'projects' && (
            <section>
              <h2 className="mb-5 text-2xl font-bold text-[#03002E]">Proyectos de {student.name}</h2>
              {studentProjects.length > 0 ? <div className="unid-project-grid">{studentProjects.map((item, index) => <div key={item.id} className="unid-project-grid-item animate-fade-in" style={{ animationDelay: `${Math.min(index * 60, 600)}ms` }}><UnidProjectCard project={item} onOpen={onOpenProject || (() => {})} /></div>)}</div> : <div className="rounded-2xl bg-white p-12 text-center text-sm text-[#817A74]">Este estudiante todavía no ha publicado proyectos.</div>}
            </section>
          )}
        </section>
      </div>
    </main>
  );
}
