import React, { useMemo, useState } from 'react';
import { ASSETS, REFERENCES } from '../data/scientificData';
import { ReferenceItem } from '../types/viridiflux';
import { FigureImage } from '../components/FigureImage';

type TopicFilter = 'All' | ReferenceItem['topic'];

const TOPICS: TopicFilter[] = [
  'All',
  'NADES Chemistry',
  'Cooling & Metrics',
  'Energy & Water',
  'Heat Transfer',
];

const ASSUMPTIONS_LEDGER = [
  {
    module: 'Water Calculator',
    assumption: '30-day standard month; 365-day year',
    rationale: 'Provides consistent reproducible scaling from daily IT energy (P_IT × h).',
  },
  {
    module: 'Water Calculator',
    assumption: 'Onsite (direct) WUE only',
    rationale:
      'Follows Green Grid White Paper #35; upstream grid-generation water depends on local fuel mix and is excluded.',
  },
  {
    module: 'Cooling Comparison',
    assumption: 'Low / Midpoint / High literature ranges',
    rationale:
      'Avoids presenting a single universal WUE or PUE where climate, wet-bulb temperature, and plant design vary widely.',
  },
  {
    module: 'Cooling Comparison',
    assumption: 'Cooling energy isolated from (PUE − 1)',
    rationale:
      'Separates illustrative cooling-plant electricity from UPS, PDU, and lighting overhead; actual sub-metering is required for site audits.',
  },
  {
    module: 'NADES Simulator',
    assumption: 'Single smooth circular tube (constant heat flux)',
    rationale:
      'Allows exact transparent application of laminar (Nu = 4.36) and Dittus–Boelter / Blasius correlations before detailed micro-channel CFD.',
  },
  {
    module: 'NADES Simulator',
    assumption: 'Illustrative Arrhenius viscosity model (E_a/R = 2,600 K)',
    rationale:
      'Demonstrates qualitative viscosity reduction with temperature; real NADES follow composition-specific VFT or Arrhenius curves.',
  },
];

export const AboutPage: React.FC = () => {
  const [topicFilter, setTopicFilter] = useState<TopicFilter>('All');

  const filteredReferences = useMemo(
    () =>
      topicFilter === 'All'
        ? REFERENCES
        : REFERENCES.filter((ref) => ref.topic === topicFilter),
    [topicFilter]
  );

  return (
    <div className="bg-canvas">
      {/* Header */}
      <section className="border-b border-line bg-alabaster">
        <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
          <div className="max-w-3xl">
            <p className="text-xs font-medium text-forest">
              Module 05 · Documentation &amp; Literature
            </p>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              About &amp; References
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
              Scientific background on data-centre cooling challenges, Natural Deep Eutectic
              Solvent (NADES) chemistry, bio-derived heat-transfer research, sustainable water
              management, and the exact assumptions used throughout ViridiFlux.
            </p>
          </div>
        </div>
      </section>

      {/* Editorial Research Sections */}
      <section className="mx-auto max-w-7xl space-y-16 px-5 py-12 sm:px-8 lg:py-16">
        {/* 1. Data-Centre Cooling Challenges */}
        <article className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="font-mono text-xs text-forest">01</p>
            <h2 className="mt-1 font-display text-xl font-semibold text-ink">
              Data-Centre Cooling Challenges
            </h2>
          </div>
          <div className="max-w-2xl space-y-4 text-[15px] leading-relaxed text-ink-secondary lg:col-span-8">
            <p>
              Virtually every watt of electrical power supplied to computing equipment is dissipated
              as heat. Historically, room-level air cooling handled rack densities of 5–10 kW, but
              modern artificial-intelligence and high-performance computing racks routinely exceed
              30–100 kW. Because air has a low density (~1.2 kg/m³) and modest specific heat
              capacity (~1.005 kJ/(kg·K)), moving huge volumes of air creates high fan energy
              overhead and localised hotspots.
            </p>
            <p>
              Operators commonly track <strong className="font-medium text-ink">PUE</strong> (total
              facility energy divided by IT energy) alongside{' '}
              <strong className="font-medium text-ink">WUE</strong> (annual onsite water usage in
              litres divided by IT energy in kWh). Optimising one metric alone can worsen the other:
              evaporative cooling towers lower PUE relative to dry mechanical chillers by exploiting
              water’s high latent heat of vaporisation, but shift the environmental burden onto
              local freshwater supplies.
            </p>
          </div>
        </article>

        {/* 2. NADES Chemistry */}
        <article className="grid grid-cols-1 gap-8 border-t border-line pt-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="font-mono text-xs text-forest">02</p>
            <h2 className="mt-1 font-display text-xl font-semibold text-ink">NADES Chemistry</h2>
            <div className="mt-6">
              <FigureImage
                src={ASSETS.nadesGlassSamples}
                alt="Borosilicate laboratory flasks and graduated cylinder holding clear and pale amber-green viscous bio-derived liquid samples beside a stainless steel thermometer probe"
                aspectClass="aspect-[4/3]"
                caption="Illustrative visual of laboratory-scale liquid formulations. NADES appearance ranges from clear to pale amber depending on metabolite precursors and water content."
              />
            </div>
          </div>
          <div className="max-w-2xl space-y-4 text-[15px] leading-relaxed text-ink-secondary lg:col-span-8">
            <p>
              <strong className="font-medium text-ink">Deep Eutectic Solvents (DES)</strong>,
              described by Abbott and colleagues in 2003, are liquid mixtures formed by combining a{' '}
              <strong className="font-medium text-ink">hydrogen-bond acceptor (HBA)</strong> and a{' '}
              <strong className="font-medium text-ink">hydrogen-bond donor (HBD)</strong> at a
              specific molar ratio. Extensive intermolecular hydrogen bonding disrupts the crystal
              lattices of the pure solid components, depressing the freezing point well below that
              of either ingredient alone.
            </p>
            <p>
              <strong className="font-medium text-ink">
                Natural Deep Eutectic Solvents (NADES)
              </strong>
              —a subclass named by Choi et al. (2011)—are assembled strictly from naturally
              occurring primary metabolites such as choline chloride, betaine, amino acids, glycerol,
              sugars, and organic acids (for example, malic, citric, or lactic acid), often with
              controlled molar proportions of water. They can be prepared with high atom economy by
              gentle heating and stirring, typically show negligible vapour pressure at ambient
              temperatures, and are widely studied in green chemistry for biodegradability and low
              toxicity relative to many synthetic solvents.
            </p>
          </div>
        </article>

        {/* 3. Bio-Derived Cooling-Fluid Research */}
        <article className="grid grid-cols-1 gap-8 border-t border-line pt-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="font-mono text-xs text-forest">03</p>
            <h2 className="mt-1 font-display text-xl font-semibold text-ink">
              Bio-Derived Cooling-Fluid Research
            </h2>
          </div>
          <div className="max-w-2xl space-y-4 text-[15px] leading-relaxed text-ink-secondary lg:col-span-8">
            <p>
              Liquid-cooling loops currently rely on inhibited water–glycol mixtures for indirect
              cold-plate systems, or synthetic hydrocarbon (PAO), ester, and fluorinated dielectric
              fluids for single-phase immersion. Growing regulatory scrutiny over persistent
              fluorochemicals and interest in renewable feedstocks have motivated academic research
              into plant-derived esters, hydrophobic DES, and NADES as candidate thermal-management
              fluids.
            </p>
            <p>
              However,{' '}
              <strong className="font-medium text-ink">
                NADES are not yet a drop-in commercial replacement
              </strong>{' '}
              for data-centre coolants. Published thermophysical studies highlight four active
              engineering hurdles:
            </p>
            <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink-secondary">
              <li>
                <strong className="font-medium text-ink">High viscosity:</strong> Strong
                hydrogen-bond networks make many neat NADES viscous at room temperature (often
                50–300+ mPa·s), increasing pumping power and suppressing turbulent mixing unless
                modified by hydration, elevated temperature, or formulation design.
              </li>
              <li>
                <strong className="font-medium text-ink">Ionic conductivity:</strong> Salt-based
                NADES (such as choline chloride mixtures) conduct electricity and cannot safely
                immerse bare electronics; only non-ionic or hydrophobic dielectric compositions can
                be considered for direct immersion.
              </li>
              <li>
                <strong className="font-medium text-ink">Thermal conductivity vs. water:</strong>{' '}
                Typical organic NADES exhibit lower thermal conductivity (~0.18–0.35 W/(m·K)) and
                specific heat capacity than pure water (~0.607 W/(m·K), ~4.18 kJ/(kg·K)).
              </li>
              <li>
                <strong className="font-medium text-ink">Long-term durability:</strong> Copper,
                aluminium, and polymer seal compatibility, hygroscopic moisture absorption, and
                multi-year thermal stability require sustained experimental qualification.
              </li>
            </ul>
          </div>
        </article>

        {/* 4. Sustainable Water Management */}
        <article className="grid grid-cols-1 gap-8 border-t border-line pt-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="font-mono text-xs text-forest">04</p>
            <h2 className="mt-1 font-display text-xl font-semibold text-ink">
              Sustainable Water Management
            </h2>
          </div>
          <div className="max-w-2xl space-y-4 text-[15px] leading-relaxed text-ink-secondary lg:col-span-8">
            <p>
              Reducing cooling-water impact begins with continuous sub-metering and reporting of
              both direct onsite water (WUE) and watershed stress context. Engineering levers
              include transitioning from open evaporative cooling towers to closed-loop dry coolers
              (potentially with seasonal adiabatic trim on peak heatwave days), sourcing reclaimed
              or non-potable water where available, and raising chilled-water or liquid-loop supply
              temperatures within ASHRAE guidelines.
            </p>
            <p>
              Higher coolant return temperatures (40–55 °C in direct-to-chip or immersion loops)
              unlock the possibility of exporting low-grade waste heat to adjacent buildings,
              greenhouses, or district heating networks—converting a cooling disposal challenge into
              a shared community resource.
            </p>
          </div>
        </article>

        {/* Methodology & Assumptions Ledger */}
        <div className="border-t border-line pt-12">
          <h2 className="font-display text-xl font-semibold text-ink">
            Methodology &amp; Assumptions Ledger
          </h2>
          <p className="mt-1.5 text-sm text-ink-muted">
            Summary of key simplifications applied across ViridiFlux calculations.
          </p>
          <div className="mt-5 overflow-x-auto rounded-md border border-line">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-line bg-alabaster text-ink-muted">
                  <th className="px-4 py-3 font-medium">Module</th>
                  <th className="px-4 py-3 font-medium">Assumption</th>
                  <th className="px-4 py-3 font-medium">Rationale &amp; Scope Boundary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line bg-canvas">
                {ASSUMPTIONS_LEDGER.map((row) => (
                  <tr key={row.assumption}>
                    <td className="px-4 py-3 font-medium text-ink whitespace-nowrap">
                      {row.module}
                    </td>
                    <td className="px-4 py-3 font-mono text-ink-secondary">{row.assumption}</td>
                    <td className="px-4 py-3 leading-relaxed text-ink-secondary">
                      {row.rationale}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Selected References */}
        <div className="border-t border-line pt-12">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold text-ink">Selected References</h2>
              <p className="mt-1 text-sm text-ink-muted">
                Foundational peer-reviewed papers, engineering standards, and public energy reports.
              </p>
            </div>
            <div
              role="group"
              aria-label="Filter references by topic"
              className="flex flex-wrap gap-1.5"
            >
              {TOPICS.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => setTopicFilter(topic)}
                  className={`rounded-md border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    topicFilter === topic
                      ? 'border-forest bg-forest-tint text-forest-dark'
                      : 'border-line bg-canvas text-ink-secondary hover:border-line-strong hover:text-ink'
                  }`}
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>

          <ol className="mt-6 divide-y divide-line border-y border-line">
            {filteredReferences.map((ref, idx) => (
              <li key={ref.id} className="py-4">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-4">
                  <span className="font-mono text-xs text-ink-muted tabular-nums">
                    [{idx + 1}]
                  </span>
                  <div className="flex-1">
                    <p className="text-sm leading-relaxed text-ink">
                      {ref.authors} ({ref.year}). <em className="italic">{ref.title}</em>{' '}
                      <span className="text-ink-secondary">{ref.publication}</span>
                    </p>
                    <p className="mt-1 text-xs text-ink-muted">
                      {ref.topic} · {ref.relevance}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>

        {/* Scientific Integrity Statement */}
        <div className="rounded-md border border-line bg-alabaster p-6">
          <h2 className="font-display text-sm font-semibold text-ink">
            Scientific Integrity &amp; Usage Notice
          </h2>
          <p className="mt-2 max-w-4xl text-xs leading-relaxed text-ink-secondary">
            ViridiFlux is designed for educational analysis, preliminary sustainability screening,
            and transparent discussion of bio-derived cooling research. It intentionally avoids
            inventing proprietary performance gains for NADES or guaranteeing energy/water savings
            for specific facilities. Engineering deployment decisions require site-specific climate
            data, metered electrical and water inventories, laboratory fluid qualification, and
            qualified thermal-engineering review.
          </p>
        </div>
      </section>
    </div>
  );
};
