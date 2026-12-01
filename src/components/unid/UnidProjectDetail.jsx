import { useState } from 'react';

export default function UnidProjectDetail({ project, onBack, onOpenStudent }) {
  const images = (Array.isArray(project?.images) && project.images.length ? project.images : [project?.image]).filter(Boolean).slice(0, 4);
  const [activeImage, setActiveImage] = useState(0);
  const currentImage = images[activeImage] || '';

  const moveImage = (direction) => {
    if (images.length < 2) return;
    setActiveImage((current) => (current + direction + images.length) % images.length);
  };

  return (
    <main className="min-h-screen bg-[#EAF3FB] pb-16 text-[#03002E]">
      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={onBack} className="inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold text-[#C49A00] transition hover:bg-white hover:text-[#03002E]">
            <span aria-hidden="true">←</span> Volver a proyectos
          </button>
          {onOpenStudent && <button type="button" onClick={() => onOpenStudent(project)} className="rounded-full border border-[#C49A00]/40 bg-white px-4 py-2 text-sm font-bold text-[#03002E] transition hover:bg-[#FFF1B8]">Ver perfil de {project.author}</button>}
        </div>

        <section className="mt-5 overflow-hidden rounded-3xl border border-[#F0D36B] bg-white shadow-xl">
          <div className="grid lg:grid-cols-[minmax(0,1.35fr)_minmax(20rem,0.65fr)]">
            <div className="relative min-h-[22rem] bg-[#03002E] sm:min-h-[34rem]">
              {currentImage ? <img src={currentImage} alt={`${project.title} — imagen ${activeImage + 1}`} className="h-full min-h-[22rem] w-full object-contain sm:min-h-[34rem]" /> : <div className="flex min-h-[22rem] items-center justify-center text-[#B8B5C8]">Este proyecto no tiene imágenes.</div>}
              {images.length > 1 && <>
                <button type="button" onClick={() => moveImage(-1)} aria-label="Imagen anterior" className="absolute left-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-[#FFC514]/90 text-2xl font-bold text-[#03002E] shadow-lg transition hover:bg-[#FFD64D]">‹</button>
                <button type="button" onClick={() => moveImage(1)} aria-label="Imagen siguiente" className="absolute right-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-[#FFC514]/90 text-2xl font-bold text-[#03002E] shadow-lg transition hover:bg-[#FFD64D]">›</button>
                <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2 rounded-full bg-[#03002E]/75 px-3 py-2">
                  {images.map((image, index) => <button key={image} type="button" onClick={() => setActiveImage(index)} aria-label={`Ver imagen ${index + 1}`} aria-current={activeImage === index ? 'true' : undefined} className={`h-2.5 rounded-full transition-all ${activeImage === index ? 'w-8 bg-[#FFC514]' : 'w-2.5 bg-white/60 hover:bg-white'}`} />)}
                </div>
              </>}
            </div>

            <div className="flex flex-col p-6 sm:p-9">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C49A00]">Proyecto UNID</p>
              <h1 className="mt-3 break-words text-3xl font-bold leading-tight text-[#03002E] sm:text-4xl">{project.title}</h1>
              <p className="mt-4 text-sm font-semibold text-[#817A74]">Por {project.author}</p>
              {project.category && <p className="mt-1 break-words text-sm text-[#817A74]">{project.category}{project.status ? ` · ${project.status}` : ''}</p>}
              <div className="mt-7 border-t border-[#D7E6F2] pt-6">
                <h2 className="text-lg font-bold text-[#03002E]">Sobre el proyecto</h2>
                <p className="mt-3 break-words whitespace-pre-line text-sm leading-7 text-[#5D6F85]">{project.description || 'Este proyecto todavía no tiene una descripción.'}</p>
              </div>
              {project.tags?.length > 0 && <div className="mt-7"><h2 className="text-sm font-bold uppercase tracking-wide text-[#C49A00]">Etiquetas</h2><div className="mt-3 flex flex-wrap gap-2">{project.tags.map((tag) => <span key={tag} className="rounded-full bg-[#EAF3FB] px-3 py-1.5 text-xs font-semibold text-[#496B8D]">{tag}</span>)}</div></div>}
              {project.links?.length > 0 && <div className="mt-7 border-t border-[#D7E6F2] pt-6"><h2 className="text-sm font-bold uppercase tracking-wide text-[#C49A00]">Enlaces</h2><div className="mt-3 space-y-2">{project.links.map((link) => <a key={`${link.platform}-${link.url}`} href={link.url} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-xl bg-[#F8FBFE] px-3 py-2 text-sm font-semibold text-[#496B8D] transition hover:bg-[#EAF3FB]"><span>{link.platform}</span><span aria-hidden="true">↗</span></a>)}</div></div>}
              {project.collaborators?.length > 0 && <div className="mt-7 border-t border-[#D7E6F2] pt-6"><h2 className="text-sm font-bold uppercase tracking-wide text-[#C49A00]">Personas que colaboraron</h2><div className="mt-3 space-y-2">{project.collaborators.map((person) => <div key={`${person.name}-${person.contact_url || ''}`} className="flex items-center justify-between gap-3 rounded-xl bg-[#F8FBFE] px-3 py-2 text-sm"><span className="font-semibold text-[#03002E]">{person.name}</span>{person.contact_url && <a href={person.contact_url} target="_blank" rel="noreferrer" className="font-semibold text-[#496B8D] hover:underline">Contacto ↗</a>}</div>)}</div></div>}
              <div className="mt-auto pt-8">{project.projectUrl ? <a href={project.projectUrl} target="_blank" rel="noreferrer" className="inline-flex w-full items-center justify-center rounded-xl bg-[#FFC514] px-5 py-3 font-bold text-[#03002E] transition hover:bg-[#FFD64D]">Visitar enlace del proyecto ↗</a> : <p className="text-xs text-[#817A74]">Este proyecto no tiene un enlace externo.</p>}</div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
