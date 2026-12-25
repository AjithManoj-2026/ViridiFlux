import React, { useCallback, useEffect, useState } from 'react';
import { DEFAULT_FACILITY } from './data/scientificData';
import { FacilityConfig, PageId } from './types/viridiflux';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { CalculatorPage } from './pages/CalculatorPage';
import { ComparisonPage } from './pages/ComparisonPage';
import { NadesSimulatorPage } from './pages/NadesSimulatorPage';
import { DashboardPage } from './pages/DashboardPage';
import { AboutPage } from './pages/AboutPage';

const STORAGE_KEY = 'viridiflux_facility_v1';
const VALID_PAGES: PageId[] = [
  'home',
  'calculator',
  'comparison',
  'simulator',
  'dashboard',
  'about',
];

function readInitialPage(): PageId {
  try {
    const hash = window.location.hash.replace(/^#\/?/, '') as PageId;
    if (VALID_PAGES.includes(hash)) return hash;
  } catch {
    // Ignore hash read issues in restricted contexts
  }
  return 'home';
}

function readInitialFacility(): FacilityConfig {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_FACILITY;
    const parsed = JSON.parse(raw) as Partial<FacilityConfig>;
    return {
      servers:
        typeof parsed.servers === 'number' && parsed.servers >= 1 && parsed.servers <= 500_000
          ? Math.round(parsed.servers)
          : DEFAULT_FACILITY.servers,
      itPowerKw:
        typeof parsed.itPowerKw === 'number' &&
        parsed.itPowerKw >= 0.1 &&
        parsed.itPowerKw <= 500_000
          ? parsed.itPowerKw
          : DEFAULT_FACILITY.itPowerKw,
      hoursPerDay:
        typeof parsed.hoursPerDay === 'number' &&
        parsed.hoursPerDay >= 0.5 &&
        parsed.hoursPerDay <= 24
          ? parsed.hoursPerDay
          : DEFAULT_FACILITY.hoursPerDay,
      wue:
        typeof parsed.wue === 'number' && parsed.wue >= 0 && parsed.wue <= 10
          ? parsed.wue
          : DEFAULT_FACILITY.wue,
      baselineCoolingId: parsed.baselineCoolingId ?? DEFAULT_FACILITY.baselineCoolingId,
      targetCoolingId: parsed.targetCoolingId ?? DEFAULT_FACILITY.targetCoolingId,
      estimateTier:
        parsed.estimateTier === 'low' ||
        parsed.estimateTier === 'mid' ||
        parsed.estimateTier === 'high'
          ? parsed.estimateTier
          : DEFAULT_FACILITY.estimateTier,
    };
  } catch {
    return DEFAULT_FACILITY;
  }
}

export function App() {
  const [activePage, setActivePage] = useState<PageId>(readInitialPage);
  const [facility, setFacility] = useState<FacilityConfig>(readInitialFacility);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(facility));
    } catch {
      // Ignore storage quota or sandbox errors
    }
  }, [facility]);

  useEffect(() => {
    const onHashChange = () => {
      setActivePage(readInitialPage());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleNavigate = useCallback((page: PageId) => {
    setActivePage(page);
    try {
      const nextHash = page === 'home' ? '' : `#${page}`;
      if (window.location.hash !== nextHash) {
        window.history.pushState(null, '', nextHash || window.location.pathname);
      }
    } catch {
      // Ignore history API restrictions
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleUpdateFacility = useCallback((patch: Partial<FacilityConfig>) => {
    setFacility((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetFacility = useCallback(() => {
    setFacility(DEFAULT_FACILITY);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-forest focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to main content
      </a>

      <Header activePage={activePage} onNavigate={handleNavigate} />

      <main id="main-content" className="flex-1">
        {activePage === 'home' && <HomePage onNavigate={handleNavigate} />}
        {activePage === 'calculator' && (
          <CalculatorPage
            facility={facility}
            onUpdateFacility={handleUpdateFacility}
            onResetFacility={handleResetFacility}
            onNavigate={handleNavigate}
          />
        )}
        {activePage === 'comparison' && (
          <ComparisonPage
            facility={facility}
            onUpdateFacility={handleUpdateFacility}
            onNavigate={handleNavigate}
          />
        )}
        {activePage === 'simulator' && <NadesSimulatorPage />}
        {activePage === 'dashboard' && (
          <DashboardPage
            facility={facility}
            onUpdateFacility={handleUpdateFacility}
            onNavigate={handleNavigate}
          />
        )}
        {activePage === 'about' && <AboutPage />}
      </main>

      <Footer onNavigate={handleNavigate} />
    </div>
  );
}

export default App;
