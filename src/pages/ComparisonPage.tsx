import React, { useMemo, useState } from 'react';
import { ChartConfiguration } from 'chart.js';
import { ArrowRight } from 'lucide-react';
import { CHART_COLORS, COOLING_SYSTEMS } from '../data/scientificData';
import {
  CoolingSystemId,
  EstimateTier,
  FacilityConfig,
  PageId,
} from '../types/viridiflux';
import { calculateSystemMetrics, formatNum } from '../utils/calculations';
import { ChartCanvas } from '../components/ChartCanvas';

interface ComparisonPageProps {
  facility: FacilityConfig;
  onUpdateFacility: (patch: Partial<FacilityConfig>) => void;
  onNavigate: (page: PageId) => void;
}

const TIERS: { id: EstimateTier; label: string }[] = [
  { id: 'low', label: 'Low (Best-case)' },
  { id: 'mid', label: 'Midpoint (Typical)' },
  { id: 'high', label: 'High (Conservative)' },
];

type ChartMetric = 'water' | 'energy' | 'pue-wue';

export const ComparisonPage: React.FC<ComparisonPageProps> = ({
  facility,
  onUpdateFacility,
  onNavigate,
}) => {
  const [chartMetric, setChartMetric] = useState<ChartMetric>('water');
  const [selectedSystemId, setSelectedSystemId] = useState<CoolingSystemId>('direct-to-chip');

  const metrics = useMemo(
    () =>
      COOLING_SYSTEMS.map((sys) =>
        calculateSystemMetrics(sys, facility, facility.estimateTier)
      ),
    [facility]
  );

  const selectedMetric =
    metrics.find((m) => m.system.id === selectedSystemId) ?? metrics[0];

  const chartConfig = useMemo<ChartConfiguration<'bar'>>(() => {
    const labels = metrics.map((m) => m.system.shortName);

    if (chartMetric === 'water') {
      return {
        type: 'bar',
        data: {
          labels,
          datasets: [
            {
              label: 'Annual Onsite Water (ML/year)',
              data: metrics.map((m) => Number(m.annualWaterMegaliters.toFixed(2))),
              backgroundColor: metrics.map((m) =>
                m.system.id === facility.targetCoolingId
                  ? CHART_COLORS.forest
                  : m.system.id === facility.baselineCoolingId
                  ? CHART_COLORS.hydro
                  : CHART_COLORS.slateLight
              ),
              borderColor: metrics.map((m) =>
                m.system.id === facility.targetCoolingId
                  ? CHART_COLORS.forest
                  : m.system.id === facility.baselineCoolingId
                  ? CHART_COLORS.hydro
                  : CHART_COLORS.slate
              ),
              borderWidth: 1,
              borderRadius: 2,
            },
          ],
        },
        options: {
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: (ctx) => `${formatNum(Number(ctx.parsed.y), 2)} ML/year`,
              },
            },
          },
          scales: {
            x: { grid: { display: false }, ticks: { color: CHART_COLORS.tick } },
            y: {
              beginAtZero: true,
              grid: { color: CHART_COLORS.grid },
              ticks: { color: CHART_COLORS.tick },
              title: {
                display: true,
                text: 'Annual Water (ML/year)',
                color: CHART_COLORS.tick,
                font: { size: 11 },
              },
            },
          },
        },
      };
    }

    if (chartMetric === 'energy') {
      return {
        type: 'bar',
        data: {
          labels,
          datasets: [
            {
              label: 'Cooling Energy (MWh/year)',
              data: metrics.map((m) => Number(m.annualCoolingEnergyMwh.toFixed(1))),
              backgroundColor: CHART_COLORS.forest,
              borderRadius: 2,
            },
            {
              label: 'Other Overhead — UPS/PDU (MWh/year)',
              data: metrics.map((m) => Number(m.annualOtherOverheadMwh.toFixed(1))),
              backgroundColor: CHART_COLORS.slateLight,
              borderRadius: 2,
            },
          ],
        },
        options: {
          plugins: {
            tooltip: {
              callbacks: {
                label: (ctx) => `${ctx.dataset.label}: ${formatNum(Number(ctx.parsed.y), 1)} MWh`,
              },
            },
          },
          scales: {
            x: { stacked: true, grid: { display: false }, ticks: { color: CHART_COLORS.tick } },
            y: {
              stacked: true,
              beginAtZero: true,
              grid: { color: CHART_COLORS.grid },
              ticks: { color: CHART_COLORS.tick },
              title: {
                display: true,
                text: 'Non-IT Overhead Energy (MWh/year)',
                color: CHART_COLORS.tick,
                font: { size: 11 },
              },
            },
          },
        },
      };
    }

    return {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Onsite WUE (L/kWh)',
            data: metrics.map((m) => Number(m.wue.toFixed(2))),
            backgroundColor: CHART_COLORS.hydro,
            borderRadius: 2,
          },
          {
            label: 'PUE (Total / IT Power)',
            data: metrics.map((m) => Number(m.pue.toFixed(2))),
            backgroundColor: CHART_COLORS.charcoalSoft,
            borderRadius: 2,
          },
        ],
      },
      options: {
        scales: {
          x: { grid: { display: false }, ticks: { color: CHART_COLORS.tick } },
          y: {
            beginAtZero: true,
            grid: { color: CHART_COLORS.grid },
            ticks: { color: CHART_COLORS.tick },
            title: {
              display: true,
              text: 'Metric Value (WUE in L/kWh, PUE ratio)',
              color: CHART_COLORS.tick,
              font: { size: 11 },
            },
          },
        },
      },
    };
  }, [metrics, chartMetric, facility.baselineCoolingId, facility.targetCoolingId]);

  return (
    <div className="bg-canvas">
      {/* Page Header */}
      <section className="border-b border-line bg-alabaster">
        <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-forest">Module 02 · Architecture Analysis</p>
              <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                Cooling System Comparison
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
                Side-by-side comparison scaled to your current facility load of{' '}
                <span className="font-mono font-medium text-ink tabular-nums">
                  {formatNum(facility.itPowerKw, 0)} kW
                </span>{' '}
                ({formatNum(facility.servers, 0)} servers · {facility.hoursPerDay} h/day). Figures
                reflect published literature ranges rather than guaranteed site metrics.
              </p>
            </div>

            {/* Estimate Tier Segmented Control */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-medium text-ink-muted">
                Literature estimate tier
              </span>
              <div
                role="group"
                aria-label="Literature estimate tier"
                className="inline-flex rounded-md border border-line bg-canvas p-1"
              >
                {TIERS.map((tier) => (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => onUpdateFacility({ estimateTier: tier.id })}
                    className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      facility.estimateTier === tier.id
                        ? 'bg-forest text-white'
                        : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {tier.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl space-y-10 px-5 py-10 sm:px-8">
        {/* Interactive Chart + Detail Split */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <div className="rounded-md border border-line bg-canvas p-6 lg:col-span-7">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-ink">
                  Quantitative Comparison
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Baseline shown in slate blue · Target shown in forest green (water view)
                </p>
              </div>
              <div
                role="tablist"
                aria-label="Comparison chart metric"
                className="inline-flex rounded-md border border-line bg-alabaster p-1"
              >
                {(
                  [
                    { id: 'water', label: 'Water' },
                    { id: 'energy', label: 'Cooling Energy' },
                    { id: 'pue-wue', label: 'WUE & PUE' },
                  ] as { id: ChartMetric; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={chartMetric === tab.id}
                    onClick={() => setChartMetric(tab.id)}
                    className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      chartMetric === tab.id
                        ? 'bg-canvas text-ink shadow-2xs'
                        : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6">
              <ChartCanvas
                config={chartConfig}
                heightClass="h-80"
                ariaLabel={`Bar chart comparing four cooling systems on ${chartMetric}`}
              />
            </div>
          </div>

          {/* Focused Architecture Profile */}
          <div className="rounded-md border border-line bg-alabaster p-6 lg:col-span-5">
            <p className="text-xs font-medium text-ink-muted">Selected System Profile</p>
            <h2 className="mt-1 font-display text-lg font-semibold text-ink">
              {selectedMetric.system.name}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
              {selectedMetric.system.mechanism}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-4 border-y border-line py-4">
              <div>
                <p className="text-[11px] text-ink-muted">Onsite WUE ({facility.estimateTier})</p>
                <p className="mt-0.5 font-mono text-base font-semibold text-ink tabular-nums">
                  {selectedMetric.wue.toFixed(2)}{' '}
                  <span className="text-xs font-normal text-ink-muted">L/kWh</span>
                </p>
                <p className="font-mono text-[11px] text-ink-muted tabular-nums">
                  Range: {selectedMetric.system.wue.low.toFixed(2)}–
                  {selectedMetric.system.wue.high.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-ink-muted">PUE ({facility.estimateTier})</p>
                <p className="mt-0.5 font-mono text-base font-semibold text-ink tabular-nums">
                  {selectedMetric.pue.toFixed(2)}
                </p>
                <p className="font-mono text-[11px] text-ink-muted tabular-nums">
                  Range: {selectedMetric.system.pue.low.toFixed(2)}–
                  {selectedMetric.system.pue.high.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-ink-muted">Annual water</p>
                <p className="mt-0.5 font-mono text-base font-semibold text-ink tabular-nums">
                  {formatNum(selectedMetric.annualWaterMegaliters, 2)}{' '}
                  <span className="text-xs font-normal text-ink-muted">ML/yr</span>
                </p>
              </div>
              <div>
                <p className="text-[11px] text-ink-muted">Cooling energy</p>
                <p className="mt-0.5 font-mono text-base font-semibold text-ink tabular-nums">
                  {formatNum(selectedMetric.annualCoolingEnergyMwh, 0)}{' '}
                  <span className="text-xs font-normal text-ink-muted">MWh/yr</span>
                </p>
              </div>
            </div>

            <dl className="mt-4 space-y-3 text-xs">
              <div>
                <dt className="font-medium text-ink">Water profile</dt>
                <dd className="mt-0.5 leading-relaxed text-ink-secondary">
                  {selectedMetric.system.waterProfile}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-ink">Environmental impact</dt>
                <dd className="mt-0.5 leading-relaxed text-ink-secondary">
                  {selectedMetric.system.environmentalImpact}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-ink">Key engineering constraints</dt>
                <dd className="mt-0.5 leading-relaxed text-ink-secondary">
                  {selectedMetric.system.keyConstraints}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Comparative Matrix Table */}
        <div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-ink">
                Full Comparative Matrix
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Click any row to inspect its environmental profile, or assign Baseline and Target
                for the Efficiency Dashboard.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-forest whitespace-nowrap hover:text-forest-dark"
            >
              <span>Inspect baseline vs. target in Dashboard</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 overflow-x-auto rounded-md border border-line">
            <table className="w-full min-w-[820px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-line bg-alabaster text-ink-muted">
                  <th className="px-4 py-3 font-medium">Cooling Architecture</th>
                  <th className="px-4 py-3 font-medium">WUE (L/kWh)</th>
                  <th className="px-4 py-3 font-medium">Annual Water (ML)</th>
                  <th className="px-4 py-3 font-medium">PUE</th>
                  <th className="px-4 py-3 font-medium">Cooling Energy (MWh)</th>
                  <th className="px-4 py-3 font-medium">Thermal Efficiency</th>
                  <th className="px-4 py-3 font-medium">Rack Density</th>
                  <th className="px-4 py-3 font-medium text-right">Dashboard Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line bg-canvas">
                {metrics.map((m) => {
                  const isSelected = m.system.id === selectedSystemId;
                  const isBaseline = m.system.id === facility.baselineCoolingId;
                  const isTarget = m.system.id === facility.targetCoolingId;
                  return (
                    <tr
                      key={m.system.id}
                      onClick={() => setSelectedSystemId(m.system.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-alabaster' : 'hover:bg-alabaster/60'
                      }`}
                    >
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-ink">{m.system.name}</div>
                        <div className="mt-0.5 text-[11px] text-ink-muted">
                          {m.system.supplyTempRangeC}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono tabular-nums text-ink">
                        <div>{m.wue.toFixed(2)}</div>
                        <div className="text-[11px] text-ink-muted">
                          {m.system.wue.low.toFixed(2)}–{m.system.wue.high.toFixed(2)}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono font-medium tabular-nums text-ink">
                        {formatNum(m.annualWaterMegaliters, 2)}
                      </td>
                      <td className="px-4 py-3.5 font-mono tabular-nums text-ink">
                        <div>{m.pue.toFixed(2)}</div>
                        <div className="text-[11px] text-ink-muted">
                          {m.system.pue.low.toFixed(2)}–{m.system.pue.high.toFixed(2)}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono tabular-nums text-ink">
                        <div>{formatNum(m.annualCoolingEnergyMwh, 0)}</div>
                        <div className="text-[11px] text-ink-muted">
                          {formatNum(m.coolingShareOfTotalPct, 1)}% of total
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-ink-secondary">
                        <div className="font-medium text-ink">
                          {m.system.thermalEfficiencyLabel}
                        </div>
                        <div className="text-[11px] text-ink-muted">{m.system.thermalCapture}</div>
                      </td>
                      <td className="px-4 py-3.5 font-mono tabular-nums text-ink-secondary">
                        {m.system.rackDensityKw}
                      </td>
                      <td
                        className="px-4 py-3.5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateFacility({ baselineCoolingId: m.system.id })
                            }
                            className={`rounded border px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                              isBaseline
                                ? 'border-hydro bg-hydro-tint text-hydro-dark'
                                : 'border-line bg-canvas text-ink-secondary hover:border-line-strong'
                            }`}
                          >
                            Baseline
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateFacility({ targetCoolingId: m.system.id })}
                            className={`rounded border px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                              isTarget
                                ? 'border-forest bg-forest-tint text-forest-dark'
                                : 'border-line bg-canvas text-ink-secondary hover:border-line-strong'
                            }`}
                          >
                            Target
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-ink-muted">
            Methodology note: Cooling energy is isolated as an illustrative share of non-IT power
            overhead (PUE − 1), separating cooling plant from UPS/PDU/lighting losses. Actual WUE
            and PUE depend strongly on climate zone, wet-bulb temperature, load utilisation, and
            whether liquid systems pair with dry coolers or adiabatic trim.
          </p>
        </div>
      </section>
    </div>
  );
};
