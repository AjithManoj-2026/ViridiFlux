import React from 'react';
import { PageId } from '../types/viridiflux';
import { BrandMark } from './BrandMark';

interface FooterProps {
  onNavigate: (page: PageId) => void;
}

const LINKS: { id: PageId; label: string }[] = [
  { id: 'home', label: 'Overview' },
  { id: 'calculator', label: 'Water Calculator' },
  { id: 'comparison', label: 'Cooling Comparison' },
  { id: 'simulator', label: 'NADES Simulator' },
  { id: 'dashboard', label: 'Efficiency Dashboard' },
  { id: 'about', label: 'About & References' },
];

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="border-t border-line bg-alabaster">
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-md">
            <div className="flex items-center gap-2.5">
              <BrandMark className="h-5 w-5" />
              <span className="font-display text-sm font-bold tracking-tight text-ink">
                VIRIDIFLUX
              </span>
            </div>
            <p className="mt-2.5 text-sm font-medium text-ink-secondary">
              Harnessing Nature. Cooling Intelligence. Conserving Water.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              An exploratory scientific calculation platform for data-centre water accounting,
              cooling-architecture comparison, and Natural Deep Eutectic Solvent (NADES)
              thermophysical screening. Hypothetical inputs and literature-range assumptions are
              labelled explicitly and do not constitute site engineering guarantees.
            </p>
          </div>

          <nav aria-label="Footer navigation" className="grid grid-cols-2 gap-x-10 gap-y-2.5 sm:grid-cols-3">
            {LINKS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => onNavigate(link.id)}
                className="text-left text-xs font-medium text-ink-secondary transition-colors hover:text-forest whitespace-nowrap"
              >
                {link.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-line pt-6 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <p>ViridiFlux Sustainability Research Platform</p>
          <p>All calculations run locally in your browser · No account required</p>
        </div>
      </div>
    </footer>
  );
};
