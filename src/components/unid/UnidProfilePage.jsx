import { useEffect, useState } from 'react';
import { fetchCreativeProfile } from '../../../lib/api/creativeProfile';

export default function UnidProfilePage({ profile, user, projects, onBack }) {
  const displayName = profile?.full_name || user?.user_metadata?.full_name || 'Estudiante UNID';
  const initial = displayName.charAt(0).toUpperCase();
  const [creativeProfile, setCreativeProfile] = useState(null);
  const [activeTab, setActiveTab] = useState('about');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    fetchCreativeProfile(user?.id)
      .then((data) => mounted && setCreativeProfile(data))
      .catch((error) => console.error('Error cargando el perfil UNID:', error))
      .finally(() => mounted && setIsLoading(false));
    return () => { mounted = false; };
  }, [user?.id]);

  const bannerUrl = creativeProfile?.bannerUrl || '/unid/unid-harmon-hall.png';
  const avatarUrl = creativeProfile?.avatarUrl || profile?.avatar_url;
  const skills = creativeProfile?.skills || [];
  const contactLinks = creativeProfile?.contactLinks || [];
  const portfolioUrls = creativeProfile?.portfolioUrls || [];
  const studentProjects = projects.filter((project) => project.author?.toLowerCase().includes(displayName.toLowerCase()));

  return (
    <main className="min-h-screen bg-[#F8F4EF] pb-20 text-[#03002E]">
      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
        <button type="button" onClick={onBack} className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-[#C49A00] hover:text-[#03002E]">← Volver al espacio UNID</button>

        <section className="relative overflow-visible">
          <img src={bannerUrl} alt="Banner del perfil UNID" className="h-64 w-full rounded-[2rem] object-cover shadow-lg sm:h-80" />
          <div className="absolute inset-0 rounded-[2rem] bg-gradient-to-t from-[#03002E]/80 via-transparent to-transparent" />
          <div className="relative -mt-16 flex flex-col gap-5 px-6 sm:-mt-20 sm:flex-row sm:items-end sm:px-12">
            {avatarUrl ? <img src={avatarUrl} alt={`Foto de ${displayName}`} className="h-32 w-32 rounded-3xl border-4 border-[#F8F4EF] object-cover shadow-xl sm:h-40 sm:w-40" /> : <div className="flex h-32 w-32 items-center justify-center rounded-3xl border-4 border-[#F8F4EF] bg-[#FFC514] text-6xl font-bold text-[#03002E] shadow-xl sm:h-40 sm:w-40">{initial}</div>}
            <div className="min-w-0 flex-1 pb-2">
              <h1 className="truncate text-4xl font-bold text-[#03002E] sm:text-5xl">{displayName}</h1>
              <p className="mt-1 text-lg font-semibold text-[#C49A00]">Estudiante UNID</p>
            </div>
            <button type="button" className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#C49A00] text-2xl text-[#C49A00] transition hover:bg-[#FFC514]/20" aria-label="Guardar perfil">♡</button>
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
              <div className="mt-10 border-t border-[#FFC514]/30 pt-7">
                <h3 className="text-lg font-bold uppercase tracking-wide text-[#FFC514]">Habilidades</h3>
                <div className="mt-4 flex flex-wrap gap-2">{skills.length ? skills.map((skill) => <span key={skill} className="rounded-full bg-[#FFC514] px-3 py-1.5 text-sm font-bold text-[#03002E]">{skill}</span>) : <span className="text-[#B8B5C8]">Aún no hay habilidades agregadas.</span>}</div>
              </div>
              <div className="mt-10 border-t border-[#FFC514]/30 pt-7">
                <h3 className="text-lg font-bold uppercase tracking-wide text-[#FFC514]">Contacto y redes</h3>
                <p className="mt-4 break-words text-sm text-[#E4E2F3]">{user?.email || profile?.email}</p>
                {contactLinks.length > 0 && <div className="mt-4 space-y-2">{contactLinks.map((link) => <a key={link.platform} href={link.url} target="_blank" rel="noreferrer" className="block text-sm font-semibold text-[#FFC514] hover:underline">{link.platform}</a>)}</div>}
              </div>
            </section>

            <section className="rounded-3xl bg-[#03002E] p-7 text-[#F8F4EF] shadow-lg sm:p-9">
              <h2 className="text-3xl font-bold">Portafolio</h2>
              {isLoading ? <p className="mt-10 text-[#B8B5C8]">Cargando portafolio...</p> : portfolioUrls.length > 0 ? <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">{portfolioUrls.map((url, index) => <img key={url} src={url} alt={`Trabajo ${index + 1} de ${displayName}`} className="aspect-square w-full rounded-2xl object-cover" />)}</div> : <div className="mt-8 flex min-h-48 items-center justify-center rounded-2xl border border-[#FFC514]/50 px-6 text-center text-[#B8B5C8]">Este estudiante todavía no ha subido trabajos a su portafolio.</div>}
            </section>
          </div>
        ) : (
          <section className="mt-8 rounded-3xl bg-[#03002E] p-7 text-[#F8F4EF] shadow-lg sm:p-9">
            <h2 className="text-3xl font-bold">Proyectos UNID</h2>
            {studentProjects.length ? <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{studentProjects.map((project) => <article key={project.id} className="overflow-hidden rounded-2xl border border-[#FFC514]/50"><img src={project.image} alt={project.title} className="aspect-[4/3] w-full object-cover" /><div className="p-4"><p className="text-xs font-bold uppercase tracking-wide text-[#FFC514]">{project.category}</p><h3 className="mt-2 font-bold">{project.title}</h3></div></article>)}</div> : <p className="mt-8 rounded-2xl border border-[#FFC514]/50 p-8 text-center text-[#B8B5C8]">Este estudiante todavía no ha publicado proyectos.</p>}
          </section>
        )}
      </div>
    </main>
  );
}
