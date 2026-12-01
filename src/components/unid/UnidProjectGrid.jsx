
import { useMemo } from 'react';
import UnidProjectCard from './UnidProjectCard';

export default function UnidProjectGrid({
  projects,
  searchQuery,
  activeCareer,
  activeLevel,
  activeQuarter,
  onOpenProject,
}) {
  const filteredProjects = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase('es');

    return projects.filter((project) => {
      const matchesCareer =
        activeCareer === 'Todas' || project.career === activeCareer;
      const matchesLevel =
        activeLevel === 'Todos' || (project.career || '').startsWith(`${activeLevel} en`);
      const matchesQuarter =
        activeQuarter === 'Todos' || String(project.quarter) === String(activeQuarter);

      const searchable = [
        project.title,
        project.category,
        project.author,
        project.description,
        ...project.tags,
      ]
        .join(' ')
        .toLocaleLowerCase('es');

      return matchesCareer && matchesLevel && matchesQuarter && searchable.includes(query);
    });
  }, [projects, searchQuery, activeCareer, activeLevel, activeQuarter]);

  return (
    <section aria-label="Proyectos universitarios">
      <p className="mb-5 text-xs text-slate-500">
        {filteredProjects.length}
        {filteredProjects.length === 1
          ? ' proyecto encontrado'
          : ' proyectos encontrados'}
      </p>

      {filteredProjects.length === 0 ? (
        <div className="rounded-2xl bg-white px-6 py-20 text-center">
          <p className="font-medium text-[#03002E]">
            No se encontraron proyectos
          </p>
          <p className="mt-2 text-sm text-slate-500">
            Prueba con otra búsqueda o categoría.
          </p>
        </div>
      ) : (
        <div className="unid-project-grid">
          {filteredProjects.map((project, index) => (
            <div key={project.id} className="unid-project-grid-item animate-fade-in" style={{ animationDelay: `${Math.min(index * 60, 600)}ms` }}>
              <UnidProjectCard
                project={project}
                onOpen={onOpenProject}
              />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
