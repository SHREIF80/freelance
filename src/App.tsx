import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { AboutSection } from './components/AboutSection';
import { AdminDashboard } from './components/AdminDashboard';
import { BookingSection } from './components/BookingSection';
import { ContactFooter } from './components/ContactFooter';
import { CurriculumSection } from './components/CurriculumSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { ServicesSection } from './components/ServicesSection';
import { DEFAULT_SITE_CONTENT } from './data/defaultSiteContent';
import { auth, db, testFirestoreConnection } from './lib/firebase';
import type { ServiceType, SiteContent } from './types/course';

function mergeSiteContent(remote: Partial<SiteContent>): SiteContent {
  return {
    instructor: { ...DEFAULT_SITE_CONTENT.instructor, ...(remote.instructor || {}) },
    services: {
      consultation: {
        ...DEFAULT_SITE_CONTENT.services.consultation,
        ...(remote.services?.consultation || {}),
      },
      essentials: {
        ...DEFAULT_SITE_CONTENT.services.essentials,
        ...(remote.services?.essentials || {}),
      },
      professional: {
        ...DEFAULT_SITE_CONTENT.services.professional,
        ...(remote.services?.professional || {}),
      },
    },
    payments: {
      noteAr: remote.payments?.noteAr || DEFAULT_SITE_CONTENT.payments.noteAr,
      paymentMobileNumber: remote.payments?.paymentMobileNumber || '',
      showSharedMobileOnPublicSite: Boolean(remote.payments?.showSharedMobileOnPublicSite),
      methods: remote.payments?.methods?.length
        ? remote.payments.methods
        : DEFAULT_SITE_CONTENT.payments.methods,
    },
    contact: {
      ...DEFAULT_SITE_CONTENT.contact,
      ...(remote.contact || {}),
      linkedinUrl:
        remote.contact?.linkedinUrl?.trim() || DEFAULT_SITE_CONTENT.contact.linkedinUrl,
    },
    updatedAt: remote.updatedAt || null,
  };
}

function AppContent() {
  const [siteContent, setSiteContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [selectedService, setSelectedService] = useState<ServiceType>('professional');
  const [viewMode, setViewMode] = useState<'public' | 'admin'>(() =>
    typeof window !== 'undefined' && window.location.pathname === '/admin'
      ? 'admin'
      : 'public'
  );
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    testFirestoreConnection();

    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });

    const loadEditableContent = async () => {
      try {
        const snap = await getDoc(doc(db, 'site_content', 'main'));
        if (snap.exists()) {
          setSiteContent(mergeSiteContent(snap.data() as Partial<SiteContent>));
        }
      } catch {
        // Fallback smoothly to DEFAULT_SITE_CONTENT if not customized yet
      }
    };
    loadEditableContent();

    const onPopState = () => {
      setViewMode(window.location.pathname === '/admin' ? 'admin' : 'public');
    };
    window.addEventListener('popstate', onPopState);

    return () => {
      unsubAuth();
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  const navigateTo = (mode: 'public' | 'admin') => {
    setViewMode(mode);
    const targetPath = mode === 'admin' ? '/admin' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSelectServiceAndScroll = (serviceId: ServiceType) => {
    setSelectedService(serviceId);
    scrollToSection('booking');
  };

  if (viewMode === 'admin') {
    return (
      <AdminDashboard
        user={user}
        authReady={authReady}
        siteContent={siteContent}
        onSiteContentUpdated={setSiteContent}
        onBackToSite={() => navigateTo('public')}
      />
    );
  }

  return (
    <div dir="rtl" className="min-h-screen flex flex-col bg-[#F6F4EF] text-[#22262C]">
      <Header
        brandName={siteContent.instructor.nameAr}
        photoUrl={siteContent.instructor.photoUrl}
        onBookClick={() => scrollToSection('services')}
      />

      <main className="flex-1">
        <HeroSection
          instructor={siteContent.instructor}
          linkedinUrl={siteContent.contact.linkedinUrl}
          onBookNow={() => scrollToSection('services')}
          onExploreCourse={() => scrollToSection('curriculum')}
        />

        <ServicesSection
          services={siteContent.services}
          selectedService={selectedService}
          onSelectService={handleSelectServiceAndScroll}
        />

        <AboutSection
          instructor={siteContent.instructor}
          linkedinUrl={siteContent.contact.linkedinUrl}
        />

        <CurriculumSection
          services={siteContent.services}
          onBookService={handleSelectServiceAndScroll}
        />

        <BookingSection
          siteContent={siteContent}
          selectedService={selectedService}
          onSelectService={setSelectedService}
        />
      </main>

      <ContactFooter
        instructor={siteContent.instructor}
        contact={siteContent.contact}
        services={siteContent.services}
        onOpenAdmin={() => navigateTo('admin')}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
