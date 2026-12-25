import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { PageId } from '../types/viridiflux';
import { BrandMark } from './BrandMark';

interface HeaderProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
}

const NAV_ITEMS: { id: PageId; label: string }[] = [
  { id: 'home', label: 'Overview' },
  { id: 'calculator', label: 'Calculator' },
  { id: 'comparison', label: 'Comparison' },
  { id: 'simulator', label: 'NADES Lab' },
  { id: 'about', label: 'References' },
];

export const Header: React.FC<HeaderProps> = ({ activePage, onNavigate }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (page: PageId) => {
    onNavigate(page);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-5 sm:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="flex shrink-0 items-center gap-2.5 text-left whitespace-nowrap focus-visible:rounded-sm"
          aria-label="ViridiFlux home"
        >
          <BrandMark className="h-6 w-6 shrink-0" />
          <span className="font-display text-lg font-bold tracking-tight text-ink whitespace-nowrap">
            VIRIDIFLUX
          </span>
        </button>

        {/* Zone 2: 5 concise single-line text links */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 lg:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  isActive
                    ? 'text-forest'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute right-0 -bottom-[19px] left-0 h-[2px] bg-forest transition-opacity duration-150 ${
                    isActive ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action (plus mobile menu trigger below lg) */}
        <div className="flex shrink-0 items-center gap-3">
          <button
            type="button"
            onClick={() => handleSelect('dashboard')}
            aria-current={activePage === 'dashboard' ? 'page' : undefined}
            className={`hidden h-10 items-center justify-center rounded-md px-4 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 sm:inline-flex ${
              activePage === 'dashboard'
                ? 'bg-forest-dark text-white ring-1 ring-forest-dark'
                : 'bg-forest text-white hover:bg-forest-dark'
            }`}
          >
            Dashboard
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-line text-ink hover:bg-surface lg:hidden"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-line bg-canvas px-5 py-4 lg:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex h-11 items-center rounded-md px-3 text-left text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-forest-tint text-forest-dark'
                      : 'text-ink-secondary hover:bg-surface hover:text-ink'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleSelect('dashboard')}
              aria-current={activePage === 'dashboard' ? 'page' : undefined}
              className="mt-2 flex h-11 items-center justify-center rounded-md bg-forest px-4 text-sm font-medium text-white hover:bg-forest-dark"
            >
              Efficiency Dashboard
            </button>
          </div>
        </nav>
      )}
    </header>
  );
};
