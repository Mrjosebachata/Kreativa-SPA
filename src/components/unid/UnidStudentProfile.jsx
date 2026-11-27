import { useState } from 'react';
import UnidProjectCard from './UnidProjectCard';
import { formatCareerName } from './unidCatalog';

const students = {
  'design-01': { name: 'Estudiante de Diseño Gráfico', initials: 'DG', specialty: 'Diseño gráfico e identidad visual', bio: 'Estudiante de UNID con interés en identidad visual, diseño editorial y comunicación gráfica.', skills: ['Branding', 'Identidad', 'Editorial', 'Tipografía', 'Packaging'] },
  'art-01': { name: 'Estudiante de Ilustración', initials: 'IL', specialty: 'Ilustración y arte digital', bio: 'Estudiante de UNID con interés en ilustración, narrativa visual y expresión artística.', skills: ['Ilustración', 'Arte digital', 'Concept Art', 'Animación'] },
  'photo-01': { name: 'Estudiante de Comunicación', initials: 'CO', specialty: 'Fotografía y comunicación visual', bio: 'Estudiante de UNID con interés en fotografía, composición y comunicación visual.', skills: ['Fotografía', 'Composición', 'Retrato'] },
  'dev-01': { name: 'Estudiante de Ingeniería', initials: 'IS', specialty: 'Desarrollo web y diseño de interfaces', bio: 'Estudiante de UNID enfocado en desarrollo frontend y experiencias digitales.', skills: ['React', 'Frontend', 'UI / UX', 'Diseño web'] },
};

const statusClass = (status) => ({
  'En proceso': 'bg-blue-100 text-blue-700',
  Implementando: 'bg-[#FFF1B8] text-[#927000]',
  Completado: 'bg-green-100 text-green-700',
}[status] || 'bg-blue-100 text-blue-700');

export default function UnidStudentProfile({ project, projects, onBack, onOpenProject }) {
  const [activeTab, setActiveTab] = useState('project');
  const baseStudent = students[project.studentId] || {};
  const student = {
    ...baseStudent,
    name: baseStudent.name || project.author || 'Estudiante UNID',
    initials: baseStudent.initials || 'U',
    specialty: baseStudent.specialty || project.category || 'Proyecto universitario',
    bio: baseStudent.bio || 'Este estudiante todavía no ha agregado una descripción.',
    skills: baseStudent.skills || project.tags || [],
    avatarUrl: project.avatarUrl || '',
    career: project.career || '',
    quarter: project.quarter || null,
  };
  const studentProjects = projects.filter((item) => item.studentId === project.studentId);
  const otherProjects = studentProjects.filter((item) => item.id !== project.id);

  return (
    <main className="min-h-screen bg-[#F8F4EF] pb-16 text-[#1A1510]">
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
              {student.avatarUrl ? <img src={student.avatarUrl} alt={`Foto de ${student.name}`} className="-mt-16 h-28 w-28 shrink-0 rounded-3xl border-4 border-white object-cover shadow-xl sm:-mt-20 sm:h-36 sm:w-36" /> : <div className="-mt-16 flex h-28 w-28 shrink-0 items-center justify-center rounded-3xl border-4 border-white bg-[#03002E] text-4xl font-bold text-[#FFC514] shadow-xl sm:-mt-20 sm:h-36 sm:w-36">{student.initials}</div>}
              <div className="min-w-0 pb-1 pt-0 sm:pt-0">
                <h1 className="truncate text-3xl font-bold tracking-tight text-[#03002E] sm:text-5xl">{student.name}</h1>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-sm sm:text-base"><span className="inline-flex items-center gap-2 font-semibold text-[#C49A00]"><span className="h-2.5 w-2.5 rounded-full bg-[#FFC514]" />Estudiante UNID</span><span className="text-[#817A74]">{student.specialty}</span></div>
              </div>
            </div>
          </div>
        </section>

        <nav className="mt-5 overflow-x-auto border-b border-[#F0D36B]" aria-label="Vistas del perfil UNID">
          <div className="flex min-w-max gap-8">
            {[['project', 'Proyecto'], ['other-projects', 'Otros proyectos']].map(([id, label]) => <button key={id} type="button" onClick={() => setActiveTab(id)} className={`border-b-2 px-1 py-4 text-sm font-bold transition ${activeTab === id ? 'border-[#FFC514] text-[#C49A00]' : 'border-transparent text-[#8C8790] hover:text-[#03002E]'}`} aria-current={activeTab === id ? 'page' : undefined}>{label}</button>)}
          </div>
        </nav>

        <section className="mt-8">
          {activeTab === 'project' && <div className="grid gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.6fr)]">
            <aside className="self-start space-y-6">
              <section className="rounded-2xl bg-white p-6 shadow-sm">
                <h2 className="text-xl font-bold text-[#03002E]">Proyecto</h2>
                <p className="mt-4 text-xs font-bold uppercase tracking-wide text-[#C49A00]">{project.category}</p>
                <h3 className="mt-2 text-2xl font-bold text-[#03002E]">{project.title}</h3>
                <span className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-bold ${statusClass(project.status)}`}>{project.status || 'En proceso'}</span>
                <p className="mt-5 whitespace-pre-wrap leading-relaxed text-[#625D59]">{project.description || 'Este proyecto todavía no tiene una descripción.'}</p>
                <h3 className="mb-3 mt-7 text-sm font-bold uppercase tracking-wide text-[#03002E]">Etiquetas</h3>
                <div className="flex flex-wrap gap-2">{(project.tags || []).map((tag) => <span key={tag} className="rounded-full border border-[#F0D36B] bg-[#FFF8DF] px-3 py-1.5 text-xs font-medium text-[#03002E]">{tag}</span>)}</div>
              </section>
              <section className="rounded-2xl bg-white p-6 shadow-sm">
                <h2 className="text-lg font-bold text-[#03002E]">Información UNID</h2>
                <div className="mt-5 space-y-4 text-sm">
                  <div><p className="text-xs text-[#817A74]">Carrera</p><p className="mt-1 font-semibold text-[#03002E]">{student.career ? formatCareerName(student.career) : 'No especificada'}</p></div>
                  <div><p className="text-xs text-[#817A74]">Nivel académico</p><p className="mt-1 font-semibold text-[#03002E]">{student.quarter ? (String(student.quarter) === 'Maestría' ? 'Maestría' : `${student.quarter}º cuatrimestre`) : 'No especificado'}</p></div>
                  <div><p className="text-xs text-[#817A74]">Proyectos publicados</p><p className="mt-1 font-semibold text-[#03002E]">{studentProjects.length}</p></div>
                </div>
              </section>
            </aside>
            <section>
              <h2 className="mb-4 text-xl font-bold text-[#03002E]">Vista del proyecto</h2>
              {project.image ? <div className="overflow-hidden rounded-2xl border border-[#F0D36B] bg-white shadow-sm"><img src={project.image} alt={project.title} className="max-h-[36rem] w-full object-cover" />{project.projectUrl && <div className="p-5"><a href={project.projectUrl} target="_blank" rel="noreferrer" className="inline-flex rounded-full bg-[#FFC514] px-4 py-2 text-sm font-bold text-[#03002E] transition hover:bg-[#FFD64D]">Ver proyecto ↗</a></div>}</div> : <div className="rounded-2xl bg-white p-12 text-center text-sm text-[#817A74]">Este proyecto todavía no tiene imagen.</div>}
            </section>
          </div>}

          {activeTab === 'other-projects' && <section>
            <h2 className="mb-5 text-2xl font-bold text-[#03002E]">Otros proyectos de {student.name}</h2>
            {otherProjects.length > 0 ? <div className="masonry-grid">{otherProjects.map((item, index) => <div key={item.id} className="masonry-item animate-fade-in" style={{ animationDelay: `${Math.min(index * 60, 600)}ms` }}><UnidProjectCard project={item} onOpen={onOpenProject || (() => {})} /></div>)}</div> : <div className="rounded-2xl bg-white p-12 text-center text-sm text-[#817A74]">Este estudiante todavía no ha publicado otros proyectos.</div>}
          </section>}
        </section>
      </div>
    </main>
  );
}
