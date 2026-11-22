
import { useEffect, useState } from 'react';
import UnidProjectGrid from './UnidProjectGrid';
import UnidStudentProfile from './UnidStudentProfile';
import UnidAuthModal from './UnidAuthModal';
import UnidProfilePage from './UnidProfilePage';
import UnidProfileSettingsPage from './UnidProfileSettingsPage';
import { useAuth } from '../../../lib/auth/AuthContext';

const projects = [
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

const categories = [
  'Todos',
  'Diseño Gráfico',
  'Ilustración',
  'Fotografía',
  'Desarrollo Web',
  'Animación',
];

const unidHeroSlides = [
  {
    image: '/unid/unid-harmon-hall.png',
    alt: 'Estudiantes frente a UNID Harmon Hall',
    eyebrow: 'Comunidad UNID',
    title: 'Ideas que se convierten en experiencias.',
    position: 'object-center',
  },
  {
    image: '/unid/unid-fachada.png',
    alt: 'Fachada de UNID by Talsis',
    eyebrow: 'UNID × Kreativa',
    title: 'Descubre el talento creativo de UNID.',
    position: 'object-center',
  },
  {
    image: '/unid/unid-logo.png',
    alt: 'Logotipo de UNID',
    eyebrow: 'Portafolios universitarios',
    title: 'El talento universitario tiene un lugar.',
    position: 'object-contain',
  },
];

export default function UnidPage() {
  const { isAuthenticated, isUnidStudent, profile, user, openAuthModal, signOut } = useAuth();
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('Todos');
  const [selectedProject, setSelectedProject] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [heroSlide, setHeroSlide] = useState(0);
  const [authMode, setAuthMode] = useState(null);
  const [profileSection, setProfileSection] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('view') === 'profile' ? 'view' : null;
  });
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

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
    query.trim().length > 0 || activeCategory !== 'Todos';

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [selectedProject]);

  useEffect(() => {
    // El carrusel continúa funcionando en la página, pero se congela mientras
    // el usuario interactúa con un formulario o una sección de cuenta.
    if (isFiltering || authMode || profileSection || selectedProject) {
      return undefined;
    }

    const interval = window.setInterval(() => {
      setHeroSlide((current) => (current + 1) % unidHeroSlides.length);
    }, 6000);

    return () => window.clearInterval(interval);
  }, [authMode, isFiltering, profileSection, selectedProject]);

  const openProject = (project) => {
    setSelectedProject(project);
    setMobileMenuOpen(false);
  };

  const goHome = () => {
    setSelectedProject(null);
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

                <button
                  type="button"
                  onClick={() => setAuthMode('signup')}
                  className="hidden rounded-full bg-[#03002E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#17114F] sm:inline-flex sm:text-sm"
                >
                  Registrarse
                </button>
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
                <button type="button" onClick={() => { setAuthMode('signup'); setMobileMenuOpen(false); }} className="text-left font-semibold">
                  Registrarse
                </button>
              </>
            )}
            {isUnidStudent && (
              <button type="button" onClick={() => { setProfileSection('settings'); setMobileMenuOpen(false); }} className="text-left font-semibold">
                Configurar perfil creativo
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

      {profileSection === 'settings' && isUnidStudent ? (
        <UnidProfileSettingsPage onBack={() => setProfileSection('view')} />
      ) : profileSection === 'view' && isUnidStudent ? (
        <UnidProfilePage
          profile={profile}
          user={user}
          projects={projects}
          onBack={() => {
            setProfileSection(null);
            window.history.replaceState({}, '', '/unid');
          }}
        />
      ) : selectedProject ? (
        <UnidStudentProfile
          project={selectedProject}
          projects={projects}
          onBack={goHome}
        />
      ) : (
        <main>
          {/* HERO */}
          {!isFiltering && (
            <section
              id="inicio"
              className="relative isolate overflow-hidden bg-[#03002E] text-left"
            >
              <div className="absolute inset-0 -z-10">
                {unidHeroSlides.map((slide, index) => (
                  <img
                    key={slide.image}
                    src={slide.image}
                    alt={slide.alt}
                    className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${slide.position} ${index === heroSlide ? 'opacity-100' : 'opacity-0'}`}
                  />
                ))}
                <div className="absolute inset-0 bg-[#03002E]/65" />
                <div className="absolute inset-0 bg-gradient-to-r from-[#03002E]/95 via-[#03002E]/60 to-[#03002E]/25" />
              </div>

              <div className="mx-auto flex min-h-[24rem] max-w-7xl items-end px-4 pb-12 pt-12 sm:min-h-[27rem] sm:px-6 sm:pb-14 sm:pt-14 lg:px-8">
                <div className="max-w-2xl">
                  <p className="mb-4 text-sm font-bold uppercase tracking-[0.22em] text-[#FFC514]">
                    {unidHeroSlides[heroSlide].eyebrow}
                  </p>
                  <h1 className="max-w-xl text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
                    {unidHeroSlides[heroSlide].title}
                  </h1>
                  <p className="mt-5 max-w-xl text-base leading-relaxed text-[#E4E2F3] sm:text-lg">
                    Explora proyectos, descubre nuevas ideas y conoce el trabajo de los estudiantes de nuestra universidad.
                  </p>
                  <button
                    type="button"
                    onClick={goToProjects}
                    className="mt-8 inline-flex items-center justify-center rounded-xl bg-[#FFC514] px-6 py-3 text-sm font-bold text-[#03002E] shadow-sm transition hover:bg-[#FFD64D]"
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

              <div
                className="hide-scrollbar flex items-center gap-2 overflow-x-auto"
                role="group"
                aria-label="Filtrar proyectos por categoría"
              >
                {categories.map((category) => {
                  const active = activeCategory === category;

                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => setActiveCategory(category)}
                      aria-pressed={active}
                      className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 active:scale-95 ${
                        active
                          ? 'bg-[#03002E] text-white shadow-sm'
                          : 'bg-[#EEEEF5] text-[#55536A] hover:bg-[#E2E2EE]'
                      }`}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* GALERÍA MASONRY */}
          <section className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
            <UnidProjectGrid
              projects={projects}
              searchQuery={query}
              activeCategory={activeCategory}
              onOpenProject={openProject}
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

          <a
            href="/"
            className="text-xs font-medium text-slate-500 hover:text-[#03002E]"
          >
            Regresar a Kreativa →
          </a>
        </div>
      </footer>

      <UnidAuthModal
        isOpen={Boolean(authMode)}
        initialMode={authMode ?? 'signin'}
        onClose={() => setAuthMode(null)}
      />
    </div>
  );
}
