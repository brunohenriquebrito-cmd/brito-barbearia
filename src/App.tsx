import { useEffect, useState } from 'react';
import { AdminCashFlowApp } from './components/AdminCashFlowApp';
import { BookingScheduler } from './components/BookingScheduler';
import { ConfigModal } from './components/ConfigModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { ServicesAndBarbers } from './components/ServicesAndBarbers';
import { DEFAULT_CONFIG, SERVICES } from './data/barbershopData';
import { BarbershopConfig, BookingRecord } from './types/barbershop';

const CONFIG_STORAGE_KEY = 'navalha_corte_config_v1';
const BOOKINGS_STORAGE_KEY = 'navalha_corte_bookings_v1';

function checkIsAdminRoute(): boolean {
  const hash = window.location.hash.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  return hash === '#admin' || hash.startsWith('#admin/') || params.get('admin') === '1';
}

function loadStoredConfig(): BarbershopConfig {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<BarbershopConfig>;
    const merged = { ...DEFAULT_CONFIG, ...parsed };
    if (merged.shopName === 'Navalha & Corte') {
      merged.shopName = DEFAULT_CONFIG.shopName;
    }
    if (merged.address === 'Rua das Flores, 240') {
      merged.address = DEFAULT_CONFIG.address;
    }
    if (merged.neighborhood === 'Centro') {
      merged.neighborhood = DEFAULT_CONFIG.neighborhood;
    }
    if (merged.hoursLabel === 'Seg–Sáb · 09h às 20h') {
      merged.hoursLabel = DEFAULT_CONFIG.hoursLabel;
    }
    return merged;
  } catch {
    return DEFAULT_CONFIG;
  }
}

function loadStoredBookings(): BookingRecord[] {
  try {
    const raw = localStorage.getItem(BOOKINGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BookingRecord[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(checkIsAdminRoute);
  const [config, setConfig] = useState<BarbershopConfig>(loadStoredConfig);
  const [bookings, setBookings] = useState<BookingRecord[]>(loadStoredBookings);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([SERVICES[0].id]);
  const [isConfigOpen, setIsConfigOpen] = useState<boolean>(false);

  useEffect(() => {
    function handleRouteChange() {
      setIsAdminRoute(checkIsAdminRoute());
    }
    window.addEventListener('hashchange', handleRouteChange);
    window.addEventListener('popstate', handleRouteChange);
    return () => {
      window.removeEventListener('hashchange', handleRouteChange);
      window.removeEventListener('popstate', handleRouteChange);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota issues
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(bookings));
    } catch {
      // Ignore storage quota issues
    }
  }, [bookings]);

  function openAdminPortal() {
    window.location.hash = 'admin';
    setIsAdminRoute(true);
    window.scrollTo({ top: 0 });
  }

  function exitAdminPortal() {
    if (window.location.search.includes('admin=1')) {
      window.history.replaceState({}, '', window.location.pathname);
    }
    window.location.hash = 'inicio';
    setIsAdminRoute(false);
    window.scrollTo({ top: 0 });
  }

  function handleToggleService(serviceId: string) {
    setSelectedServiceIds((prev) => {
      if (prev.includes(serviceId)) {
        if (prev.length === 1) return prev;
        return prev.filter((id) => id !== serviceId);
      }
      return [...prev, serviceId];
    });
  }

  function handleAddBooking(booking: BookingRecord) {
    setBookings((prev) => [booking, ...prev]);
  }

  function handleRemoveBooking(bookingId: string) {
    setBookings((prev) => prev.filter((item) => item.id !== bookingId));
  }

  if (isAdminRoute) {
    return (
      <ErrorBoundary onReset={() => setIsAdminRoute(true)}>
        <AdminCashFlowApp shopName={config.shopName} onExitAdmin={exitAdminPortal} />
      </ErrorBoundary>
    );
  }

  return (
    <div className="min-h-screen bg-[#111110] text-[#F5F3EE]">
      <Header shopName={config.shopName} />

      <main>
        <HeroSection config={config} />

        <ServicesAndBarbers
          selectedServiceIds={selectedServiceIds}
          onToggleService={handleToggleService}
        />

        <BookingScheduler
          config={config}
          selectedServiceIds={selectedServiceIds}
          onToggleService={handleToggleService}
          bookings={bookings}
          onAddBooking={handleAddBooking}
          onRemoveBooking={handleRemoveBooking}
          onOpenConfig={() => setIsConfigOpen(true)}
        />
      </main>

      <Footer
        config={config}
        onOpenConfig={() => setIsConfigOpen(true)}
        onOpenAdmin={openAdminPortal}
      />

      <ConfigModal
        key={isConfigOpen ? 'open' : 'closed'}
        isOpen={isConfigOpen}
        config={config}
        onSave={setConfig}
        onClose={() => setIsConfigOpen(false)}
      />
    </div>
  );
}
