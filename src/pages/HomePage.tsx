import React from 'react';
import { ArrowRight } from 'lucide-react';
import { ASSETS, HOME_KEY_METRICS } from '../data/scientificData';
import { PageId } from '../types/viridiflux';
import { FigureImage } from '../components/FigureImage';

interface HomePageProps {
  onNavigate: (page: PageId) => void;
}

const OBJECTIVES: {
  index: string;
  title: string;
  summary: string;
  actionLabel: string;
  page: PageId;
}[] = [
  {
    index: '01.',
    title: 'Quantify Onsite Water Consumption',
    summary:
      'Estimate daily, monthly, and annual cooling-water demand from server count, IT power load, operating hours, and Water Usage Effectiveness (WUE) with visible formula steps.',
    actionLabel: 'Open Water Calculator',
    page: 'calculator',
  },
  {
    index: '02.',
    title: 'Compare Cooling Architectures',
    summary:
      'Evaluate traditional air, evaporative, direct-to-chip liquid, and immersion systems across published low, midpoint, and high literature ranges for WUE, PUE, and cooling energy.',
    actionLabel: 'Compare Systems',
    page: 'comparison',
  },
  {
    index: '03.',
    title: 'Screen Hypothetical NADES Fluids',
    summary:
      'Adjust thermal conductivity, specific heat capacity, viscosity, density, and operating temperature using classical internal-flow correlations, separated clearly from validated baselines.',
    actionLabel: 'Launch NADES Lab',
    page: 'simulator',
  },
  {
    index: '04.',
    title: 'Inspect the Water–Energy Trade-Off',
    summary:
      'Track WUE, PUE, annual water use, estimated water savings against a chosen baseline, and cooling electricity requirements in one synchronised dashboard.',
    actionLabel: 'View Efficiency Dashboard',
    page: 'dashboard',
  },
];

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  return (
    <div className="bg-canvas">
      {/* Split Hero */}
      <section className="mx-auto max-w-7xl px-5 pt-10 pb-12 sm:px-8 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <p className="text-xs font-medium tracking-wide text-forest">
                Biotechnology &amp; Thermal Sustainability Platform
              </p>
              <h1
                className="mt-4 font-display text-3xl font-bold leading-[1.12] tracking-tight text-ink sm:text-4xl lg:text-[2.75rem]"
                style={{ textWrap: 'balance' }}
              >
                Harnessing Nature. Cooling Intelligence. Conserving Water.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-secondary">
                ViridiFlux is an analytical platform for calculating data-centre water
                consumption, comparing established cooling technologies, and investigating how
                Natural Deep Eutectic Solvents (NADES) may influence heat-transfer performance and
                water stewardship.
              </p>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-muted">
                Every model exposes its underlying equations, distinguishes published reference
                values from hypothetical simulation inputs, and reports honest literature ranges
                rather than assumed savings.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('calculator')}
                className="inline-flex h-11 items-center gap-2 rounded-md bg-forest px-5 text-sm font-medium text-white whitespace-nowrap transition-colors duration-150 hover:bg-forest-dark"
              >
                <span>Calculate Water Usage</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('simulator')}
                className="inline-flex h-11 items-center gap-2 rounded-md border border-line-strong bg-canvas px-5 text-sm font-medium text-ink whitespace-nowrap transition-colors duration-150 hover:bg-surface"
              >
                <span>Explore NADES Lab</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <FigureImage
              src={ASSETS.heroCoolingLab}
              alt="Daylight-lit liquid-cooled data centre research facility with brushed stainless steel manifold piping and a clear glass flow sight-tube beside matte charcoal server racks"
              aspectClass="aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[380px]"
              className="h-full"
            />
          </div>
        </div>

        {/* Full-width 4-column Key Context Metrics Strip */}
        <div className="mt-12 grid grid-cols-1 gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {HOME_KEY_METRICS.map((metric) => (
            <div key={metric.label} className="flex flex-col justify-between bg-alabaster p-6">
              <div>
                <p className="text-xs font-medium text-ink-muted">{metric.label}</p>
                <div className="mt-2.5 flex items-baseline gap-1.5">
                  <span className="font-mono text-2xl font-semibold tracking-tight text-ink tabular-nums sm:text-3xl">
                    {metric.value}
                  </span>
                  <span className="font-mono text-xs text-ink-muted">{metric.unit}</span>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-ink-secondary">{metric.context}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Why Sustainable Cooling Matters */}
      <section className="border-t border-line bg-alabaster">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <FigureImage
                src={ASSETS.coolingManifoldDetail}
                alt="Close-up of a copper and brushed stainless steel direct-to-chip liquid cooling cold-plate heat exchanger and quick-disconnect manifold on a laboratory test bench"
                aspectClass="aspect-[4/3]"
                caption="Closed-loop cold-plate heat exchangers move heat from high-density processors into liquid loops, lowering reliance on continuous evaporative cooling."
              />
            </div>

            <div className="lg:col-span-7">
              <p className="text-xs font-medium text-hydro">Research Context</p>
              <h2
                className="mt-2 font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
                style={{ textWrap: 'balance' }}
              >
                Why Sustainable Data-Centre Cooling Matters
              </h2>

              <div className="mt-5 space-y-4 text-[15px] leading-relaxed text-ink-secondary">
                <p>
                  Modern digital infrastructure converts almost all electrical energy delivered to
                  servers into low-grade heat. Removing that heat reliably has created a direct{' '}
                  <strong className="font-medium text-ink">water–energy nexus</strong>: evaporative
                  cooling towers reduce compressor electricity compared with legacy air chillers,
                  yet consume substantial volumes of municipal or groundwater through continuous
                  evaporation and mineral blowdown—often in regions facing seasonal water scarcity.
                </p>
                <p>
                  As high-density compute pushes rack loads well past the practical limits of
                  room-level air cooling, closed-loop liquid systems (direct-to-chip cold plates and
                  single-phase immersion) allow heat rejection at higher fluid temperatures. That
                  reduces or eliminates continuous onsite evaporation while making low-grade
                  waste-heat recovery more practical.
                </p>
                <p>
                  Within this transition,{' '}
                  <strong className="font-medium text-ink">
                    Natural Deep Eutectic Solvents (NADES)
                  </strong>
                  —bio-derived liquid mixtures formed from natural metabolites such as choline
                  chloride, glycerol, sugars, and organic acids—are being studied as biodegradable,
                  low-volatility alternatives to petroleum-based or fluorochemical fluids. ViridiFlux
                  does not assume NADES outperform water; instead, it lets researchers inspect the
                  exact trade-offs between heat capacity, thermal conductivity, viscosity, and
                  pumping power.
                </p>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-6 border-t border-line pt-6 sm:grid-cols-3">
                <div>
                  <h3 className="font-display text-sm font-semibold text-ink">Transparent Scope</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                    Separates direct onsite WUE from upstream grid electricity water and states
                    every conversion constant explicitly.
                  </p>
                </div>
                <div>
                  <h3 className="font-display text-sm font-semibold text-ink">
                    Empirical Discipline
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                    Labels validated engineering baselines, early-stage laboratory DES literature,
                    and user-defined hypothetical inputs separately.
                  </p>
                </div>
                <div>
                  <h3 className="font-display text-sm font-semibold text-ink">
                    No Invented Claims
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                    Highlights practical engineering barriers—including viscosity, ionic
                    conductivity, and correlation validity limits.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Project Objectives / Platform Modules */}
      <section className="border-t border-line bg-canvas">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-20">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-forest">Platform Objectives</p>
              <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                Four Integrated Analysis Modules
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-forest whitespace-nowrap hover:text-forest-dark"
            >
              <span>Read methodology &amp; references</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {OBJECTIVES.map((item) => (
              <div
                key={item.index}
                className="flex flex-col justify-between rounded-md border border-line bg-canvas p-6 transition-colors duration-150 hover:border-line-strong sm:p-7"
              >
                <div>
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono text-sm font-medium text-forest tabular-nums">
                      {item.index}
                    </span>
                    <h3 className="font-display text-lg font-semibold text-ink">{item.title}</h3>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-ink-secondary">{item.summary}</p>
                </div>

                <div className="mt-6 border-t border-line pt-4">
                  <button
                    type="button"
                    onClick={() => onNavigate(item.page)}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-forest whitespace-nowrap transition-colors hover:text-forest-dark"
                  >
                    <span>{item.actionLabel}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
