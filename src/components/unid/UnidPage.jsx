
import { useEffect, useRef, useState } from 'react';
import UnidProjectGrid from './UnidProjectGrid';
import UnidStudentProfile from './UnidStudentProfile';
import UnidAuthModal from './UnidAuthModal';
import UnidProfilePage from './UnidProfilePage';
import UnidProfileSettingsPage from './UnidProfileSettingsPage';
import UnidProjectForm from './UnidProjectForm';
import UnidProjectDetail from './UnidProjectDetail';
import { fetchUnidProjects } from '../../../lib/api/unidProjects';
import { useAuth } from '../../../lib/auth/AuthContext';
import { formatCareerName, UNID_ACADEMIC_LEVELS, UNID_CAREERS, UNID_DEMO_MODE, UNID_LEVELS, UNID_MASTERS_LABEL } from './unidCatalog';

const demoProjects = [
  {
    id: 1,
    studentId: 'design-01',
    title: 'Identidad visual contemporánea',
    author: 'Estudiante de Diseño Gráfico',
    category: 'Diseño Gráfico',
    tags: ['Branding', 'Identidad'],
    image: 'https://picsum.photos/seed/unid-branding/600/850',
    description: 'Propuesta de identidad visual desarrollada como proyecto académico.',
  },
  {
    id: 2,
    studentId: 'art-01',
    title: 'Ilustración y expresión visual',
    author: 'Estudiante de Ilustración',
    category: 'Ilustración',
    tags: ['Ilustración', 'Arte digital'],
    image: 'https://picsum.photos/seed/unid-ilustracion/600/620',
    description: 'Exploración de técnicas de ilustración y comunicación visual.',
  },
  {
    id: 3,
    studentId: 'photo-01',
    title: 'Fotografía creativa',
    author: 'Estudiante de Comunicación',
    category: 'Fotografía',
    tags: ['Fotografía', 'Composición'],
    image: 'https://picsum.photos/seed/unid-fotografia/600/920',
    description: 'Proyecto fotográfico enfocado en composición e iluminación.',
  },
  {
    id: 4,
    studentId: 'dev-01',
    title: 'Diseño de interfaces digitales',
    author: 'Estudiante de Ingeniería',
    category: 'Desarrollo Web',
    tags: ['UI / UX', 'Diseño web'],
    image: 'https://picsum.photos/seed/unid-web/600/700',
    description: 'Interfaz digital centrada en la experiencia del usuario.',
  },
  {
    id: 5,
    studentId: 'design-01',
    title: 'Cartel editorial experimental',
    author: 'Estudiante de Diseño Gráfico',
    category: 'Diseño Gráfico',
    tags: ['Editorial', 'Tipografía'],
    image: 'https://picsum.photos/seed/unid-editorial/600/980',
    description: 'Experimentación tipográfica y composición editorial.',
  },
  {
    id: 6,
    studentId: 'art-01',
    title: 'Animación y narrativa visual',
    author: 'Estudiante de Ilustración',
    category: 'Animación',
    tags: ['Motion', 'Animación'],
    image: 'https://picsum.photos/seed/unid-motion/600/750',
    description: 'Narrativa visual mediante animación digital.',
  },
  {
    id: 7,
    studentId: 'design-01',
    title: 'Concepto de marca y empaque',
    author: 'Estudiante de Diseño Gráfico',
    category: 'Diseño Gráfico',
    tags: ['Packaging', 'Branding'],
    image: 'https://picsum.photos/seed/unid-packaging/600/680',
    description: 'Diseño de identidad y empaque para un producto conceptual.',
  },
  {
    id: 8,
    studentId: 'dev-01',
    title: 'Diseño y desarrollo frontend',
    author: 'Estudiante de Ingeniería',
    category: 'Desarrollo Web',
    tags: ['React', 'Frontend'],
    image: 'https://picsum.photos/seed/unid-frontend/600/900',
    description: 'Desarrollo académico de una aplicación web.',
  },
  {
    id: 9,
    studentId: 'photo-01',
    title: 'Composición fotográfica',
    author: 'Estudiante de Comunicación',
    category: 'Fotografía',
    tags: ['Retrato', 'Fotografía'],
    image: 'https://picsum.photos/seed/unid-retrato/600/780',
    description: 'Serie fotográfica de composición y retrato.',
  },
  {
    id: 10,
    studentId: 'art-01',
    title: 'Arte digital e ilustración',
    author: 'Estudiante de Ilustración',
    category: 'Ilustración',
    tags: ['Digital', 'Concept Art'],
    image: 'https://picsum.photos/seed/unid-digital/600/1050',
    description: 'Ilustración conceptual desarrollada en medios digitales.',
  },
];

const unidHeroSlides = [
  {
    image: 'https://digitalmedia.talisis.com/unid/foto-experiencia-en-campus.png',
    alt: 'Estudiantes caminando por las instalaciones de UNID Campus Campeche',
    eyebrow: 'Comunidad UNID Campeche',
    title: 'Tu talento encuentra un lugar para crecer.',
    position: 'object-center',
  },
  {
    image: 'https://boyance.com.mx/img/proyectos/galeria/boyance-71991a8d.jpg',
    alt: 'Fachada del campus de la Universidad Interamericana para el Desarrollo en Campeche',
    eyebrow: 'Campus Campeche',
    title: 'Un campus para convertir ideas en proyectos.',
    position: 'object-center',
  },
  {
    image: 'https://sedeco.campeche.gob.mx/wp-content/uploads/2025/08/4.jpeg',
    alt: 'Colaboración institucional de UNID en Campeche',
    eyebrow: 'UNID × Campeche',
    title: 'Conecta, aprende y crea tu siguiente historia.',
    position: 'object-center',
  },
];

export default function UnidPage() {
  const { isAuthenticated, isUnidStudent, profile, user, openAuthModal, signOut } = useAuth();
  const [query, setQuery] = useState('');
  const [activeCareer, setActiveCareer] = useState('Todas');
  const [activeLevel, setActiveLevel] = useState('Todos');
  const [activeQuarter, setActiveQuarter] = useState('Todos');
  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedProjectDetail, setSelectedProjectDetail] = useState(null);
  const [projects, setProjects] = useState(demoProjects);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [heroSlide, setHeroSlide] = useState(0);
  const [authMode, setAuthMode] = useState(null);
  const [profileSection, setProfileSection] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('view') === 'profile' ? 'view' : null;
  });
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const careerFiltersRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    fetchUnidProjects()
      .then((data) => {
        if (mounted && data) setProjects(data);
      })
      .catch((error) => console.error('Error cargando proyectos UNID:', error));
    return () => { mounted = false; };
  }, []);

  const openKreativaLogin = async () => {
    setMobileMenuOpen(false);
    await signOut();
    openAuthModal('Crea o inicia sesión con tu correo personal en KREATIVA.');
  };

  const handleUnidSignOut = async () => {
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
    await signOut();
    setProfileSection(null);
  };

  const isFiltering =
    query.trim().length > 0 || activeCareer !== 'Todas' || activeLevel !== 'Todos' || activeQuarter !== 'Todos';

  const scrollCareerFilters = (direction) => {
    careerFiltersRef.current?.scrollBy({
      left: direction * 360,
      behavior: 'smooth',
    });
  };

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [selectedProject, selectedProjectDetail]);

  useEffect(() => {
    // El carrusel continúa funcionando en la página, pero se congela mientras
    // el usuario interactúa con un formulario o una sección de cuenta.
    if (isFiltering || authMode || profileSection || selectedProject || selectedProjectDetail) {
      return undefined;
    }

    const interval = window.setInterval(() => {
      setHeroSlide((current) => (current + 1) % unidHeroSlides.length);
    }, 6000);

    return () => window.clearInterval(interval);
  }, [authMode, isFiltering, profileSection, selectedProject, selectedProjectDetail]);

  const openProjectDetail = (project) => {
    setSelectedProjectDetail(project);
    setSelectedProject(null);
    setMobileMenuOpen(false);
  };

  const openStudentProfile = (project) => {
    setSelectedProjectDetail(null);
    setSelectedProject(project);
    setMobileMenuOpen(false);
  };

  const openProject = (project) => {
    openStudentProfile(project);
  };

  const goHome = () => {
    setSelectedProject(null);
    setSelectedProjectDetail(null);
    setMobileMenuOpen(false);
  };

  const goToProjects = () => {
    setSelectedProject(null);
    setMobileMenuOpen(false);

    requestAnimationFrame(() => {
      document.getElementById('proyectos')?.scrollIntoView({
        behavior: 'smooth',
      });
    });
  };

  return (
    <div className="min-h-screen bg-[#F8F4EF] text-[#03002E]">
      {/* NAVBAR */}
      <header className="sticky top-0 z-50 h-16 border-b border-[#03002E]/10 bg-white/95 backdrop-blur-md">
        <nav className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-4 sm:gap-6">
            <a
              href="/"
              className="rounded-full bg-[#03002E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#17114F] sm:text-sm"
            >
              Volver a Kreativa
            </a>
          </div>

          <div className="flex items-center gap-2">
              <button
              type="button"
              aria-label="Notificaciones"
              className="hidden rounded-lg p-2 text-[#03002E] transition hover:bg-[#03002E]/5 sm:inline-flex"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" />
              </svg>
            </button>

            {!isAuthenticated && (
              <>
                <button
                  type="button"
                  onClick={() => setAuthMode('signin')}
                  className="hidden rounded-full border border-[#03002E]/20 px-4 py-2 text-xs font-semibold text-[#03002E] transition hover:bg-[#03002E] hover:text-white sm:inline-flex sm:text-sm"
                >
                  Iniciar sesión
                </button>

                {!UNID_DEMO_MODE && <button
                  type="button"
                  onClick={() => setAuthMode('signup')}
                  className="hidden rounded-full bg-[#03002E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#17114F] sm:inline-flex sm:text-sm"
                >
                  Registrarse
                </button>}
              </>
            )}

            {isUnidStudent && (
              <div className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((isOpen) => !isOpen)}
                  className="flex items-center gap-2 rounded-full border border-[#03002E]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#03002E] transition hover:border-[#FFC514]"
                  aria-haspopup="menu"
                  aria-expanded={accountMenuOpen}
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FFC514] font-bold">
                    {(profile?.full_name || user?.email || 'U').charAt(0).toUpperCase()}
                  </span>
                  {profile?.full_name || 'Mi cuenta'}
                  <span aria-hidden="true">⌄</span>
                </button>
                {accountMenuOpen && (
                  <div role="menu" className="absolute right-0 mt-2 w-72 rounded-2xl border border-[#03002E]/10 bg-white p-3 shadow-xl">
                    <div className="border-b border-[#03002E]/10 px-2 pb-3 pt-1">
                      <p className="truncate text-sm font-bold text-[#03002E]">{profile?.full_name || 'Estudiante UNID'}</p>
                      <p className="truncate text-xs text-slate-500">{user?.email}</p>
                    </div>
                    <button type="button" role="menuitem" onClick={() => { setProfileSection('settings'); setAccountMenuOpen(false); }} className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#03002E] transition hover:bg-[#F8F4EF]">
                      <span className="text-lg text-[#C49A00]" aria-hidden="true">✎</span>
                      Configurar perfil creativo
                    </button>
                    <button type="button" role="menuitem" onClick={() => { setProfileSection('view'); setAccountMenuOpen(false); }} className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#03002E] transition hover:bg-[#F8F4EF]">
                      <span className="text-lg text-[#C49A00]" aria-hidden="true">◉</span>
                      Ver mi perfil
                    </button>
                    <button type="button" role="menuitem" onClick={handleUnidSignOut} className="mt-2 w-full rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#03002E] transition hover:bg-[#F8F4EF]">
                      Cerrar sesión
                    </button>
                  </div>
                )}
              </div>
            )}

            {isUnidStudent && !UNID_DEMO_MODE && (
              <button
                type="button"
                onClick={() => { setProfileSection('create-project'); setAccountMenuOpen(false); }}
                className="hidden rounded-full bg-white px-4 py-2 text-xs font-bold text-[#03002E] shadow-sm transition hover:bg-[#03002E] hover:text-white hover:shadow-md sm:inline-flex sm:text-sm"
              >
                Crear proyecto
              </button>
            )}

            {isUnidStudent && (
              <button
                type="button"
                onClick={openKreativaLogin}
                className="hidden rounded-full bg-[#FFC514] px-4 py-2 text-xs font-bold text-[#03002E] transition hover:bg-[#FFD64D] sm:inline-flex sm:text-sm"
              >
                Entrar a KREATIVA
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Abrir navegación"
              aria-expanded={mobileMenuOpen}
              className="rounded-lg border border-[#03002E]/15 px-3 py-2 text-sm md:hidden"
            >
              ☰
            </button>
          </div>
        </nav>

        {mobileMenuOpen && (
          <div className="absolute left-0 right-0 top-16 flex flex-col gap-4 border-b bg-white px-6 py-5 text-sm md:hidden">
            <a href="/" className="text-left font-semibold">
              Volver a Kreativa
            </a>
            <button type="button" className="text-left font-semibold">
              Notificaciones
            </button>
            {!isAuthenticated && (
              <>
                <button type="button" onClick={() => { setAuthMode('signin'); setMobileMenuOpen(false); }} className="text-left font-semibold">
                  Iniciar sesión
                </button>
                {!UNID_DEMO_MODE && <button type="button" onClick={() => { setAuthMode('signup'); setMobileMenuOpen(false); }} className="text-left font-semibold">
                  Registrarse
                </button>}
              </>
            )}
            {isUnidStudent && (
              <button type="button" onClick={() => { setProfileSection('settings'); setMobileMenuOpen(false); }} className="text-left font-semibold">
                Configurar perfil creativo
              </button>
            )}
            {isUnidStudent && !UNID_DEMO_MODE && (
              <button type="button" onClick={() => { setProfileSection('create-project'); setMobileMenuOpen(false); }} className="text-left font-semibold">
                Crear proyecto
              </button>
            )}
            {isUnidStudent && (
              <button type="button" onClick={() => { setProfileSection('view'); setMobileMenuOpen(false); }} className="text-left font-semibold">
                Mi perfil UNID
              </button>
            )}
            {isUnidStudent && (
              <button type="button" onClick={openKreativaLogin} className="text-left font-semibold">
                Entrar a KREATIVA
              </button>
            )}
            {isUnidStudent && (
              <button type="button" onClick={handleUnidSignOut} className="text-left font-semibold">
                Cerrar sesión
              </button>
            )}
          </div>
        )}
      </header>

      {UNID_DEMO_MODE && (
        <div className="border-b border-[#C49A00]/20 bg-[#FFF8DC] px-4 py-2 text-center text-xs font-medium text-[#6D5600]">
          Versión de demostración: la creación de proyectos y el registro institucional estarán disponibles próximamente.
        </div>
      )}

      {profileSection === 'create-project' && isUnidStudent && !UNID_DEMO_MODE ? (
        <UnidProjectForm
          key="create-project"
          onBack={() => setProfileSection('view')}
          onCreated={(project) => {
            setProjects((current) => [project, ...current]);
            setProfileSection('view');
          }}
        />
      ) : profileSection === 'edit-project' && isUnidStudent && editingProject && !UNID_DEMO_MODE ? (
        <UnidProjectForm
          key={`edit-project-${editingProject.id}`}
          project={editingProject}
          onBack={() => { setEditingProject(null); setProfileSection('view'); }}
          onUpdated={(updatedProject) => {
            setProjects((current) => current.map((item) => item.id === updatedProject.id ? { ...item, ...updatedProject } : item));
            setEditingProject(null);
            setProfileSection('view');
          }}
        />
      ) : profileSection === 'settings' && isUnidStudent ? (
        <UnidProfileSettingsPage onBack={() => setProfileSection('view')} />
      ) : profileSection === 'view' && isUnidStudent ? (
        <UnidProfilePage
          profile={profile}
          user={user}
          projects={projects}
          onEditProject={UNID_DEMO_MODE ? undefined : (project) => { setEditingProject(project); setProfileSection('edit-project'); }}
          allowProjectEditing={!UNID_DEMO_MODE}
          onBack={() => {
            setProfileSection(null);
            window.history.replaceState({}, '', '/unid');
          }}
        />
      ) : selectedProjectDetail ? (
        <UnidProjectDetail
          project={selectedProjectDetail}
          onBack={goHome}
          onOpenStudent={openStudentProfile}
        />
      ) : selectedProject ? (
        <UnidStudentProfile
          project={selectedProject}
          projects={projects}
          onOpenProject={openProject}
          onBack={goHome}
        />
      ) : (
        <main>
          {/* HERO */}
          {!isFiltering && (
            <section
              id="inicio"
              className="relative isolate min-h-[24rem] overflow-hidden bg-[#03002E] text-left sm:min-h-[27rem] lg:min-h-[31rem]"
            >
              <div className="absolute inset-0 -z-10">
                {unidHeroSlides.map((slide, index) => (
                  <img
                    key={slide.image}
                    src={slide.image}
                    alt={slide.alt}
                    className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${slide.position} ${index === heroSlide ? 'opacity-100' : 'opacity-0'}`}
                  />
                ))}
                <div className="absolute inset-0 bg-[#03002E]/65" />
                <div className="absolute inset-0 bg-gradient-to-r from-[#03002E]/95 via-[#03002E]/60 to-[#03002E]/25" />
              </div>

              <div className="mx-auto flex min-h-[24rem] max-w-7xl items-center justify-center px-4 py-12 text-center sm:min-h-[27rem] sm:px-6 lg:min-h-[31rem] lg:px-8">
                <div className="max-w-4xl">
                  <p className="mb-4 text-sm font-bold uppercase tracking-[0.22em] text-[#FFC514]">
                    {unidHeroSlides[heroSlide].eyebrow}
                  </p>
                  <h1 className="mx-auto max-w-4xl text-4xl font-bold leading-tight tracking-tight text-white sm:text-6xl lg:text-7xl">
                    {unidHeroSlides[heroSlide].title}
                  </h1>
                  <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-[#E4E2F3] sm:text-xl">
                    Explora proyectos, descubre nuevas ideas y conoce el trabajo de los estudiantes de nuestra universidad.
                  </p>
                  <button
                    type="button"
                    onClick={goToProjects}
                    className="mt-9 inline-flex items-center justify-center rounded-xl bg-[#FFC514] px-7 py-4 text-base font-bold text-[#03002E] shadow-sm transition hover:bg-[#FFD64D]"
                  >
                    Explorar portafolios
                    <span className="ml-2">→</span>
                  </button>
                </div>
              </div>

              <div className="absolute bottom-6 left-4 right-4 mx-auto flex max-w-7xl items-center justify-between sm:bottom-8 sm:left-6 sm:right-6 lg:left-8 lg:right-8">
                <div className="flex items-center gap-2" aria-label="Seleccionar imagen del hero">
                  {unidHeroSlides.map((slide, index) => (
                    <button
                      key={slide.image}
                      type="button"
                      onClick={() => setHeroSlide(index)}
                      aria-label={`Ver imagen ${index + 1}`}
                      aria-current={index === heroSlide ? 'true' : undefined}
                      className={`h-2 rounded-full transition-all ${index === heroSlide ? 'w-8 bg-[#FFC514]' : 'w-2 bg-white/60 hover:bg-white'}`}
                    />
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* BUSCADOR Y FILTROS */}
          <section
            id="proyectos"
            className="sticky top-16 z-40 scroll-mt-16 border-b border-[#03002E]/10 bg-[#F8F4EF]/95 backdrop-blur-md"
          >
            <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
              <div className="relative mb-3">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="m16 16 5 5" />
                </svg>

                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Buscar proyectos, estudiantes o especialidades..."
                  aria-label="Buscar proyectos"
                  className="w-full rounded-xl border border-[#03002E]/15 bg-white py-3 pl-11 pr-4 text-sm text-[#03002E] outline-none transition placeholder:text-slate-400 focus:border-[#03002E] focus:ring-2 focus:ring-[#FFC514]/40"
                />
              </div>

              <div className="mt-4 grid min-w-0 grid-cols-[40px_minmax(0,1fr)_40px] items-center gap-2">
                  <button
                    type="button"
                    onClick={() => scrollCareerFilters(-1)}
                    aria-label="Ver carreras anteriores"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[#03002E]/10 bg-white text-lg font-bold text-[#03002E] shadow-md transition hover:bg-[#FFF1B8]"
                  >
                    ‹
                  </button>

                  <div
                    ref={careerFiltersRef}
                    className="hide-scrollbar flex min-w-0 items-center gap-2 overflow-x-auto px-1 py-1"
                    role="group"
                    aria-label="Filtrar proyectos por carrera"
                  >
                  {['Todas', ...UNID_CAREERS].map((career) => {
                    const active = activeCareer === career;

                    return (
                      <button
                        key={career}
                        type="button"
                        onClick={() => setActiveCareer(career)}
                        aria-pressed={active}
                        className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-xs font-semibold transition-all active:scale-95 sm:text-sm ${active ? 'border-[#C49A00] bg-[#C49A00] text-white shadow-sm' : 'border-transparent bg-white text-[#55536A] hover:border-[#C49A00]/30 hover:bg-[#FFF1B8]'}`}
                      >
                        {formatCareerName(career)}
                      </button>
                    );
                  })}
                  </div>

                  <button
                    type="button"
                    onClick={() => scrollCareerFilters(1)}
                    aria-label="Ver más carreras"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[#03002E]/10 bg-white text-lg font-bold text-[#03002E] shadow-md transition hover:bg-[#FFF1B8]"
                  >
                    ›
                  </button>
                </div>

              {activeCareer !== 'Todas' ? (
                <div className="mt-3">
                  <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2" role="group" aria-label="Filtrar por nivel académico">
                      <span className="mr-1 text-xs font-bold text-[#03002E]">Nivel</span>
                      {['Todos', ...UNID_LEVELS].map((level) => {
                        const isDisabled = level === UNID_MASTERS_LABEL;
                        return (
                          <button
                            key={level}
                            type="button"
                            onClick={() => !isDisabled && setActiveLevel(level)}
                            disabled={isDisabled}
                            aria-pressed={activeLevel === level}
                            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${isDisabled ? 'cursor-not-allowed bg-[#F1EEE8] text-slate-400' : activeLevel === level ? 'bg-[#03002E] text-white' : 'bg-[#F8F4EF] text-[#55536A] hover:bg-[#FFF1B8]'}`}
                          >
                            {isDisabled ? `${level} (próximamente)` : level}
                          </button>
                        );
                      })}
                    </div>

                    <label className="flex items-center gap-2 text-xs font-bold text-[#03002E] sm:border-l sm:border-[#03002E]/10 sm:pl-4">
                      <span className="whitespace-nowrap">Nivel académico</span>
                      <select
                        value={activeQuarter}
                        onChange={(event) => setActiveQuarter(event.target.value)}
                        aria-label="Filtrar proyectos por cuatrimestre"
                        className="min-w-0 rounded-xl border border-[#03002E]/15 bg-[#F8F4EF] px-3 py-2 text-xs font-semibold outline-none transition focus:border-[#C49A00] focus:ring-2 focus:ring-[#FFC514]/40"
                      >
                        <option value="Todos">Todos</option>
                        {UNID_ACADEMIC_LEVELS.map((level) => <option key={level} value={level}>{`${level}º cuatrimestre`}</option>)}
                        <option value={UNID_MASTERS_LABEL} disabled>{UNID_MASTERS_LABEL} (próximamente)</option>
                      </select>
                      <span className="text-[10px] font-normal text-slate-500">Maestría estará disponible próximamente.</span>
                    </label>
                  </div>
                </div>
              ) : (
                <p className="mt-3 px-1 text-xs text-slate-500">Selecciona una carrera para filtrar también por nivel académico y cuatrimestre.</p>
              )}
            </div>
          </section>

          {/* GALERÍA MASONRY */}
          <section className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
            <UnidProjectGrid
              projects={projects}
              searchQuery={query}
              activeCareer={activeCareer}
              activeLevel={activeLevel}
              activeQuarter={activeQuarter}
              onOpenProject={openProjectDetail}
            />
          </section>
        </main>
      )}

      {/* FOOTER */}
      <footer className="border-t border-[#03002E]/10 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 py-8 text-sm sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <p className="font-bold text-[#03002E]">
              UNID <span className="text-[#C49A00]">×</span> Kreativa
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Espacio de presentación de portafolios universitarios.
            </p>
          </div>

          <div className="text-left text-xs text-slate-500 sm:text-right">
            <p className="font-semibold text-[#03002E]">Asistencia o dudas</p>
            <p className="mt-1">Teléfono: ____________________</p>
            <p className="mt-1">Correo: ____________________</p>
          </div>
        </div>
      </footer>

      <UnidAuthModal
        isOpen={Boolean(authMode)}
        initialMode={authMode ?? 'signin'}
        allowSignup={!UNID_DEMO_MODE}
        onClose={() => setAuthMode(null)}
      />
    </div>
  );
}
