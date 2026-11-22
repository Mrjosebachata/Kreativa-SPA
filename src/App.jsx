import { useCallback, useEffect, useState } from 'react';

import CategoryFilter from './components/CategoryFilter';
import Footer from './components/Footer';
import FreelancerProfile from './components/FreelancerProfile';
import HeroSection from './components/HeroSection';
import MasonryGrid from './components/MasonryGrid';
import MessagingPage from './components/messaging/MessagingPage';
import ModerationPage from './components/moderation/ModerationPage';
import Navbar from './components/Navbar';
import UnidPage from './components/unid/UnidPage';
import NotificationsPage from './components/notifications/NotificationsPage';
import CreativeProfilePage from './components/profile/CreativeProfilePage';
import PrivateFreelancerDashboard from './components/profile/PrivateFreelancerDashboard';
import PublishServicePage from './components/publishing/PublishServicePage';

import { fetchCategories } from '../lib/api/categories';
import { fetchGigs } from '../lib/api/gigs';
import { fetchConversations } from '../lib/api/messaging';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  subscribeToNotifications,
} from '../lib/api/notifications';
import { useAuth } from '../lib/auth/AuthContext';

const PRIVATE_VIEWS = new Set([
  'messaging',
  'notifications',
  'publish',
  'creative-profile',
  'dashboard',
  'moderation',
]);

function App() {
  const {
    user,
    isAuthenticated,
    isAdmin,
    profile,
    isLoading: isAuthLoading,
    openAuthModal,
    isUnidStudent,
  } = useAuth();
  const userId = user?.id;

  const [searchQuery, setSearchQuery] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [activeCategory, setActiveCategory] = useState('Todos');
  const [selectedGigId, setSelectedGigId] = useState(null);
  const [selectedProfileId, setSelectedProfileId] = useState(null);
  const [currentView, setCurrentView] = useState('grid');
  const [creativeProfileReturnView, setCreativeProfileReturnView] =
    useState('grid');

  const [gigs, setGigs] = useState([]);
  const [categories, setCategories] = useState(['Todos']);
  const [conversations, setConversations] = useState([]);
  const [messagingConversationId, setMessagingConversationId] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const loadCatalog = useCallback(async ({ showLoading = true } = {}) => {
    try {
      if (showLoading) setIsLoadingCatalog(true);
      setLoadError(null);

      const [gigsData, categoriesData] = await Promise.all([
        fetchGigs(),
        fetchCategories(),
      ]);

      setGigs(gigsData);
      setCategories(categoriesData);
    } catch (error) {
      console.error('Error cargando el catálogo:', error);
      const errorDetail = [error?.message, error?.details, error?.hint]
        .filter(Boolean)
        .join(' · ');
      setLoadError(
        errorDetail
          ? `No se pudieron cargar los servicios: ${errorDetail}`
          : 'No se pudieron cargar los servicios. Revisa tu conexión o inténtalo de nuevo.'
      );
    } finally {
      if (showLoading) setIsLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    if (!isAuthenticated || !userId) {
      setConversations([]);
      return undefined;
    }

    let isMounted = true;

    fetchConversations(userId)
      .then((data) => {
        if (isMounted) setConversations(data);
      })
      .catch((error) => {
        console.error('Error cargando conversaciones:', error);
        if (isMounted) setConversations([]);
      });

    return () => { isMounted = false; };
  }, [isAuthenticated, userId]);

  useEffect(() => {
    if (!isAuthenticated || !userId) {
      setNotifications([]);
      return undefined;
    }

    let isMounted = true;

    fetchNotifications(userId)
      .then((data) => {
        if (isMounted) setNotifications(data);
      })
      .catch((error) => {
        console.error('Error cargando notificaciones:', error);
        if (isMounted) setNotifications([]);
      });

    const unsubscribe = subscribeToNotifications(userId, (notification) => {
      if (!isMounted) return;
      setNotifications((current) => {
        if (current.some((item) => item.id === notification.id)) return current;
        return [notification, ...current];
      });
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [isAuthenticated, userId]);

  useEffect(() => {
    if (
      (PRIVATE_VIEWS.has(currentView) && !isAuthenticated) ||
      (currentView === 'moderation' && !isAdmin)
    ) {
      setCurrentView('grid');
    }
  }, [currentView, isAdmin, isAuthenticated]);

  const refreshConversations = async () => {
    if (!isAuthenticated || !userId) return;

    try {
      const data = await fetchConversations(userId);
      setConversations(data);
    } catch (error) {
      console.error('Error actualizando conversaciones:', error);
    }
  };

  const handleCreativeProfileSaved = async () => {
    await Promise.all([
      loadCatalog({ showLoading: false }),
      refreshConversations(),
    ]);
  };

  const handleReviewSubmitted = async () => {
    await Promise.all([
      loadCatalog({ showLoading: false }),
      refreshConversations(),
    ]);
  };

  const handleSelectFreelancer = (gigId) => {
    setSelectedGigId(gigId);
    setSelectedProfileId(null);
    setCurrentView('profile');
    window.scrollTo(0, 0);
  };

  const handleBackToGrid = () => {
    setSelectedGigId(null);
    setSelectedProfileId(null);
    setCurrentView('grid');
    window.scrollTo(0, 0);
  };

  const handleOpenMessaging = () => {
    if (!isAuthenticated || !userId) {
      openAuthModal('Inicia sesión para acceder a tus conversaciones.');
      return;
    }

    setCurrentView('messaging');
    setMessagingConversationId(null);
    void refreshConversations();
    window.scrollTo(0, 0);
  };

  const handleOpenCommissionChat = async (commissionId) => {
    if (!isAuthenticated || !userId) {
      openAuthModal('Inicia sesión para abrir el chat de esta comisión.');
      return;
    }

    try {
      const data = await fetchConversations(userId);
      setConversations(data);
      setMessagingConversationId(
        data.find((conversation) => conversation.commissionId === commissionId)?.id ?? null
      );
    } catch (error) {
      console.error('Error cargando el chat de la comisión:', error);
      setMessagingConversationId(null);
    }

    setCurrentView('messaging');
    window.scrollTo(0, 0);
  };

  const handleOpenNotifications = () => {
    if (!isAuthenticated || !userId) {
      openAuthModal('Inicia sesión para consultar tus notificaciones.');
      return;
    }

    setCurrentView('notifications');
    window.scrollTo(0, 0);
  };

  const handleOpenPublishing = () => {
    if (isUnidStudent) return;
    if (!isAuthenticated || !userId) {
      openAuthModal('Inicia sesión para publicar un servicio.');
      return;
    }

    setCurrentView('publish');
    window.scrollTo(0, 0);
  };

  const handleOpenCreativeProfile = (returnView = 'grid') => {
    if (isUnidStudent) return;
    if (!isAuthenticated || !userId) {
      openAuthModal('Inicia sesión para configurar tu perfil creativo.');
      return;
    }

    setCreativeProfileReturnView(returnView);
    setCurrentView('creative-profile');
    window.scrollTo(0, 0);
  };

  const handleOpenOwnProfile = () => {
    if (!isAuthenticated || !userId) {
      openAuthModal('Inicia sesión para ver tu perfil creativo.');
      return;
    }

    if (isUnidStudent) {
      window.location.href = '/unid?view=profile';
      return;
    }

    setSelectedGigId(null);
    setSelectedProfileId(userId);
    setCurrentView('profile');
    window.scrollTo(0, 0);
  };

  const handleOpenDashboard = () => {
    const marketplaceRole = profile?.marketplace_role ?? profile?.role;
    if (isUnidStudent) return;
    if (!isAuthenticated || !userId) {
      openAuthModal('Inicia sesión para abrir tu tablero.');
      return;
    }
    if (!['freelancer', 'both'].includes(marketplaceRole)) return;
    setCurrentView('dashboard');
    window.scrollTo(0, 0);
  };

  const handleOpenModeration = () => {
    if (!isAuthenticated || !userId || !isAdmin) return;

    setCurrentView('moderation');
    window.scrollTo(0, 0);
  };

  const handleBackFromCreativeProfile = () => {
    setCurrentView(creativeProfileReturnView);
    window.scrollTo(0, 0);
  };

  const handlePublished = async () => {
    await loadCatalog({ showLoading: false });
    setActiveCategory('Todos');
    setSearchQuery('');
    setSearchInput('');
    setSelectedGigId(null);
    setCurrentView('grid');
    window.scrollTo(0, 0);
  };

  const handleSearchChange = (value) => {
    setSearchInput(value);
    setSearchQuery(value);
  };

  const handleSearchSubmit = (value = searchInput) => {
    setSearchQuery(value.trim());
  };

  const handleMarkNotificationRead = async (notificationId) => {
    try {
      await markNotificationRead(notificationId);
      setNotifications((current) =>
        current.map((notification) =>
          notification.id === notificationId
            ? {
                ...notification,
                is_read: true,
                read_at: new Date().toISOString(),
              }
            : notification
        )
      );
    } catch (error) {
      console.error('Error marcando la notificación:', error);
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    if (!userId) return;

    try {
      await markAllNotificationsRead(userId);
      const readAt = new Date().toISOString();
      setNotifications((current) =>
        current.map((notification) => ({
          ...notification,
          is_read: true,
          read_at: notification.read_at ?? readAt,
        }))
      );
    } catch (error) {
      console.error('Error marcando las notificaciones:', error);
    }
  };

  const handleOpenNotification = async (notification) => {
    if (!notification.is_read) {
      await handleMarkNotificationRead(notification.id);
    }

    if (notification.entity_type === 'commission') {
      handleOpenMessaging();
      return;
    }

    handleBackToGrid();
  };

  const showHero = activeCategory === 'Todos';
  const unreadCount = conversations.reduce(
    (sum, conversation) => sum + (conversation.unreadCount || 0),
    0
  );
  const unreadNotificationCount = notifications.reduce(
    (sum, notification) => sum + (notification.is_read ? 0 : 1),
    0
  );
  const isLoading = isAuthLoading || isLoadingCatalog;
  const viewingOwnProfile =
    currentView === 'profile' && Boolean(selectedProfileId) && !selectedGigId;
  const navbarProps = {
    onSearch: handleSearchChange,
    onSearchSubmit: handleSearchSubmit,
    onOpenMessaging: handleOpenMessaging,
    onOpenNotifications: handleOpenNotifications,
    onPublishService: handleOpenPublishing,
    onConfigureProfile: handleOpenCreativeProfile,
    onViewProfile: handleOpenOwnProfile,
    onOpenDashboard: handleOpenDashboard,
    onOpenModeration: handleOpenModeration,
    unreadCount,
    unreadNotificationCount,
    showSearch: !showHero && !viewingOwnProfile,
    searchValue: searchInput,
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream-100">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-brand border-t-transparent" />
          <p className="text-sm text-warm-500">Cargando KREATIVA...</p>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream-100 px-4">
        <div className="max-w-sm text-center">
          <div className="mb-4 text-4xl">⚠️</div>
          <h2 className="mb-2 text-lg font-bold text-warm-900">Algo salió mal</h2>
          <p className="mb-4 text-sm text-warm-500">{loadError}</p>
          <button
            onClick={() => void loadCatalog()}
            className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  if (currentView === 'profile' && (selectedGigId || selectedProfileId)) {
    return (
      <div className="flex min-h-screen flex-col bg-cream-100 font-jakarta">
        <Navbar {...navbarProps} />
        <main className="flex-1">
          <FreelancerProfile
            gigId={selectedGigId}
            profileId={selectedProfileId}
            onBack={handleBackToGrid}
          />
        </main>
        <Footer />
      </div>
    );
  }

  if (currentView === 'dashboard' && isAuthenticated && userId) {
    const marketplaceRole = profile?.marketplace_role ?? profile?.role;
    if (['freelancer', 'both'].includes(marketplaceRole)) {
      return (
        <div className="flex min-h-screen flex-col bg-cream-100 font-jakarta">
          <Navbar {...navbarProps} />
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={handleBackToGrid}
              className="mb-6 inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium text-gold transition hover:bg-gold/10"
            >
              ← Volver
            </button>
            <PrivateFreelancerDashboard userId={userId} onOpenChat={handleOpenCommissionChat} />
          </main>
          <Footer />
        </div>
      );
    }
  }

  if (currentView === 'messaging' && isAuthenticated && userId) {
    return (
      <div className="flex min-h-screen flex-col bg-cream-100 font-jakarta">
        <main className="flex-1">
          <MessagingPage
            conversations={conversations}
            currentUserId={userId}
            onBack={handleBackToGrid}
            initialConversationId={messagingConversationId}
            onConversationsChange={refreshConversations}
            onReviewSubmitted={handleReviewSubmitted}
          />
        </main>
      </div>
    );
  }

  if (currentView === 'notifications' && isAuthenticated && userId) {
    return (
      <div className="flex min-h-screen flex-col bg-cream-100 font-jakarta">
        <Navbar {...navbarProps} />
        <NotificationsPage
          notifications={notifications}
          onBack={handleBackToGrid}
          onMarkRead={handleMarkNotificationRead}
          onMarkAllRead={handleMarkAllNotificationsRead}
          onOpenNotification={handleOpenNotification}
        />
        <Footer />
      </div>
    );
  }

  if (currentView === 'publish' && isAuthenticated && userId) {
    return (
      <div className="flex min-h-screen flex-col bg-cream-100 font-jakarta">
        <Navbar {...navbarProps} />
        <PublishServicePage
          onBack={handleBackToGrid}
          onPublished={handlePublished}
          onConfigureProfile={() => handleOpenCreativeProfile('publish')}
        />
        <Footer />
      </div>
    );
  }

  if (currentView === 'creative-profile' && isAuthenticated && userId) {
    return (
      <div className="flex min-h-screen flex-col bg-cream-100 font-jakarta">
        <Navbar {...navbarProps} />
        <CreativeProfilePage
          onBack={handleBackFromCreativeProfile}
          onPublishService={handleOpenPublishing}
          onProfileSaved={handleCreativeProfileSaved}
        />
        <Footer />
      </div>
    );
  }

  if (currentView === 'moderation' && isAuthenticated && userId && isAdmin) {
    return (
      <div className="flex min-h-screen flex-col bg-cream-100 font-jakarta">
        <Navbar {...navbarProps} />
        <ModerationPage onBack={handleBackToGrid} />
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-cream-100 font-jakarta">
      <Navbar {...navbarProps} />
      <HeroSection
        isVisible={showHero}
        searchValue={searchInput}
        onSearch={handleSearchChange}
        onSearchSubmit={handleSearchSubmit}
        onStartProject={() => openAuthModal('Inicia sesión para comenzar tu proyecto.')}
      />
      <CategoryFilter
        categories={categories}
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
      />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 sm:px-6 lg:px-8">
        <div id="servicios">
          <MasonryGrid
            gigs={gigs}
            searchQuery={searchQuery}
            activeCategory={activeCategory}
            onSelectFreelancer={handleSelectFreelancer}
          />
        </div>
      </main>
      <Footer />
    </div>
  );
}

function AppRouter() {
  const pathname = window.location.pathname.replace(/\/$/, '');

  if (pathname === '/unid') {
    return <UnidPage />;
  }

  return <App />;
}

export default AppRouter;
