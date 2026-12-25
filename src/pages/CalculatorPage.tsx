import React, { useEffect, useMemo, useState } from 'react';
import { ChartConfiguration } from 'chart.js';
import { ArrowRight, RotateCcw } from 'lucide-react';
import {
  CHART_COLORS,
  DEFAULT_FACILITY,
  FACILITY_PRESETS,
} from '../data/scientificData';
import { FacilityConfig, PageId } from '../types/viridiflux';
import {
  calculateWaterUsage,
  DAYS_PER_MONTH,
  DAYS_PER_YEAR,
  formatNum,
  formatWaterVolume,
  HOUSEHOLD_LITERS_PER_DAY,
  OLYMPIC_POOL_LITERS,
  validateCalculatorInputs,
} from '../utils/calculations';
import { ChartCanvas } from '../components/ChartCanvas';

interface CalculatorPageProps {
  facility: FacilityConfig;
  onUpdateFacility: (patch: Partial<FacilityConfig>) => void;
  onResetFacility: () => void;
  onNavigate: (page: PageId) => void;
}

const WUE_BENCHMARKS = [
  { label: 'Closed dry-cooler (~0.10)', value: 0.1 },
  { label: 'Air-cooled w/ trim (~0.40)', value: 0.4 },
  { label: 'Hybrid liquid (~0.70)', value: 0.7 },
  { label: 'Evaporative mid (~1.80)', value: 1.8 },
  { label: 'High-evap tower (~2.60)', value: 2.6 },
];

export const CalculatorPage: React.FC<CalculatorPageProps> = ({
  facility,
  onUpdateFacility,
  onResetFacility,
  onNavigate,
}) => {
  const [raw, setRaw] = useState({
    servers: String(facility.servers),
    itPowerKw: String(facility.itPowerKw),
    hoursPerDay: String(facility.hoursPerDay),
    wue: facility.wue.toFixed(2),
  });

  // Keep raw strings synced only when facility changes externally (e.g. preset/reset)
  // without clobbering intermediate typing such as "1." or "1.80".
  useEffect(() => {
    setRaw((prev) => ({
      servers: Number(prev.servers) === facility.servers ? prev.servers : String(facility.servers),
      itPowerKw:
        Number(prev.itPowerKw) === facility.itPowerKw ? prev.itPowerKw : String(facility.itPowerKw),
      hoursPerDay:
        Number(prev.hoursPerDay) === facility.hoursPerDay
          ? prev.hoursPerDay
          : String(facility.hoursPerDay),
      wue: Number(prev.wue) === facility.wue ? prev.wue : facility.wue.toFixed(2),
    }));
  }, [facility.servers, facility.itPowerKw, facility.hoursPerDay, facility.wue]);

  const { errors, parsed } = useMemo(() => validateCalculatorInputs(raw), [raw]);

  const handleFieldChange = (
    field: 'servers' | 'itPowerKw' | 'hoursPerDay' | 'wue',
    value: string
  ) => {
    const next = { ...raw, [field]: value };
    setRaw(next);
    const check = validateCalculatorInputs(next);
    if (check.parsed) {
      onUpdateFacility(check.parsed);
    }
  };

  const applyPreset = (presetId: string) => {
    const preset = FACILITY_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    onUpdateFacility({
      servers: preset.servers,
      itPowerKw: preset.itPowerKw,
      hoursPerDay: preset.hoursPerDay,
      wue: preset.wue,
    });
  };

  const handleReset = () => {
    onResetFacility();
    setRaw({
      servers: String(DEFAULT_FACILITY.servers),
      itPowerKw: String(DEFAULT_FACILITY.itPowerKw),
      hoursPerDay: String(DEFAULT_FACILITY.hoursPerDay),
      wue: DEFAULT_FACILITY.wue.toFixed(2),
    });
  };

  const activeInputs = parsed ?? {
    servers: facility.servers,
    itPowerKw: facility.itPowerKw,
    hoursPerDay: facility.hoursPerDay,
    wue: facility.wue,
  };

  const result = useMemo(
    () =>
      calculateWaterUsage(
        activeInputs.servers,
        activeInputs.itPowerKw,
        activeInputs.hoursPerDay,
        activeInputs.wue
      ),
    [activeInputs]
  );

  const hasErrors = Object.keys(errors).length > 0;
  const dailyFormatted = formatWaterVolume(result.dailyWaterLiters);
  const monthlyFormatted = formatWaterVolume(result.monthlyWaterLiters);
  const annualFormatted = formatWaterVolume(result.annualWaterLiters);

  // Chart 1: Cumulative water consumption across 12 months (using exact 30-day steps up to 365-day year end)
  const cumulativeChartConfig = useMemo<ChartConfiguration<'bar'>>(() => {
    const monthLabels = [
      'M1', 'M2', 'M3', 'M4', 'M5', 'M6',
      'M7', 'M8', 'M9', 'M10', 'M11', 'M12',
    ];
    const monthlyM3 = monthLabels.map((_, idx) => {
      const days = idx === 11 ? DAYS_PER_YEAR - DAYS_PER_MONTH * 11 : DAYS_PER_MONTH;
      return Number(((result.dailyWaterLiters * days) / 1000).toFixed(2));
    });
    const cumulativeML = monthLabels.reduce<number[]>((acc, _, idx) => {
      const prev = idx === 0 ? 0 : acc[idx - 1];
      acc.push(Number((prev + monthlyM3[idx] / 1000).toFixed(3)));
      return acc;
    }, []);

    return {
      type: 'bar',
      data: {
        labels: monthLabels,
        datasets: [
          {
            label: 'Cumulative Volume (ML)',
            data: cumulativeML,
            backgroundColor: CHART_COLORS.hydroMid,
            borderColor: CHART_COLORS.hydro,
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
              label: (ctx) => `Cumulative: ${formatNum(Number(ctx.parsed.y), 3)} ML`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: CHART_COLORS.tick },
          },
          y: {
            beginAtZero: true,
            grid: { color: CHART_COLORS.grid },
            ticks: { color: CHART_COLORS.tick },
            title: {
              display: true,
              text: 'Megalitres (ML)',
              color: CHART_COLORS.tick,
              font: { size: 11 },
            },
          },
        },
      },
    };
  }, [result.dailyWaterLiters]);

  // Chart 2: WUE sensitivity sweep (0.0 to 3.5 L/kWh)
  const sensitivityChartConfig = useMemo<ChartConfiguration<'line'>>(() => {
    const wuePoints = [0, 0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.8, 2.0, 2.25, 2.5, 3.0, 3.5];
    const annualML = wuePoints.map((w) =>
      Number(((result.annualItEnergyKwh * w) / 1_000_000).toFixed(3))
    );

    return {
      type: 'line',
      data: {
        labels: wuePoints.map((w) => w.toFixed(2)),
        datasets: [
          {
            label: 'Annual Water (ML/year)',
            data: annualML,
            borderColor: CHART_COLORS.forest,
            backgroundColor: CHART_COLORS.forestSoft,
            borderWidth: 2,
            fill: true,
            tension: 0,
            pointRadius: 3,
            pointHoverRadius: 5,
            pointBackgroundColor: CHART_COLORS.forest,
          },
        ],
      },
      options: {
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: (items) => `WUE: ${items[0]?.label} L/kWh`,
              label: (ctx) => `Annual water: ${formatNum(Number(ctx.parsed.y), 3)} ML/yr`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: CHART_COLORS.tick },
            title: {
              display: true,
              text: 'Onsite WUE (L/kWh)',
              color: CHART_COLORS.tick,
              font: { size: 11 },
            },
          },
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
  }, [result.annualItEnergyKwh]);

  const powerDensityNote = useMemo(() => {
    if (result.wattsPerServer > 2500) {
      return 'High average power per server (>2.5 kW/unit), consistent with dense multi-GPU nodes. Confirm against metered rack load.';
    }
    if (result.wattsPerServer < 100) {
      return 'Low average power per server (<100 W/unit), consistent with edge or heavily idle nodes.';
    }
    return null;
  }, [result.wattsPerServer]);

  return (
    <div className="bg-canvas">
      {/* Page Header */}
      <section className="border-b border-line bg-alabaster">
        <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-forest">Module 01 · Water Accounting</p>
              <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                Water Usage Calculator
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
                Calculate direct onsite cooling-water consumption using the Green Grid Water Usage
                Effectiveness (WUE) definition. Validated values sync automatically with the
                Cooling Comparison and Efficiency Dashboard.
              </p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex h-10 items-center gap-2 self-start rounded-md border border-line-strong bg-canvas px-3.5 text-xs font-medium text-ink whitespace-nowrap hover:bg-surface sm:self-auto"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Defaults</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main Split Workspace */}
      <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left: Parameter Inputs */}
          <div className="rounded-md border border-line bg-canvas p-6 lg:col-span-5">
            <h2 className="font-display text-base font-semibold text-ink">Facility Parameters</h2>
            <p className="mt-1 text-xs text-ink-muted">
              Select an illustrative preset or enter metered site values.
            </p>

            {/* Presets */}
            <div className="mt-4 flex flex-wrap gap-1.5">
              {FACILITY_PRESETS.map((preset) => {
                const isSelected =
                  facility.servers === preset.servers &&
                  facility.itPowerKw === preset.itPowerKw &&
                  facility.wue === preset.wue;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset.id)}
                    className={`rounded-md border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      isSelected
                        ? 'border-forest bg-forest-tint text-forest-dark'
                        : 'border-line bg-alabaster text-ink-secondary hover:border-line-strong hover:text-ink'
                    }`}
                    title={preset.note}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-6 space-y-5 border-t border-line pt-6">
              {/* Number of servers */}
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <label htmlFor="calc-servers" className="text-sm font-medium text-ink">
                    Number of servers
                  </label>
                  <span className="font-mono text-xs text-ink-muted">units (1–500,000)</span>
                </div>
                <input
                  id="calc-servers"
                  type="number"
                  min={1}
                  max={500000}
                  step={1}
                  value={raw.servers}
                  onChange={(e) => handleFieldChange('servers', e.target.value)}
                  aria-invalid={Boolean(errors.servers)}
                  aria-describedby={errors.servers ? 'err-servers' : undefined}
                  className={`mt-1.5 h-10 w-full rounded-md border px-3 font-mono text-sm tabular-nums text-ink bg-canvas ${
                    errors.servers
                      ? 'border-error bg-error-tint'
                      : 'border-line-strong focus:border-forest'
                  }`}
                />
                {errors.servers && (
                  <p id="err-servers" className="mt-1 text-xs font-medium text-error">
                    Error: {errors.servers}
                  </p>
                )}
              </div>

              {/* Total IT Power */}
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <label htmlFor="calc-power" className="text-sm font-medium text-ink">
                    Total IT power
                  </label>
                  <span className="font-mono text-xs text-ink-muted">kW (0.1–500,000)</span>
                </div>
                <input
                  id="calc-power"
                  type="number"
                  min={0.1}
                  max={500000}
                  step="any"
                  value={raw.itPowerKw}
                  onChange={(e) => handleFieldChange('itPowerKw', e.target.value)}
                  aria-invalid={Boolean(errors.itPowerKw)}
                  aria-describedby={errors.itPowerKw ? 'err-power' : undefined}
                  className={`mt-1.5 h-10 w-full rounded-md border px-3 font-mono text-sm tabular-nums text-ink bg-canvas ${
                    errors.itPowerKw
                      ? 'border-error bg-error-tint'
                      : 'border-line-strong focus:border-forest'
                  }`}
                />
                {errors.itPowerKw && (
                  <p id="err-power" className="mt-1 text-xs font-medium text-error">
                    Error: {errors.itPowerKw}
                  </p>
                )}
              </div>

              {/* Operating hours per day */}
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <label htmlFor="calc-hours" className="text-sm font-medium text-ink">
                    Operating hours per day
                  </label>
                  <span className="font-mono text-xs text-ink-muted">h/day (0.5–24)</span>
                </div>
                <div className="mt-1.5 flex items-center gap-3">
                  <input
                    id="calc-hours"
                    type="number"
                    min={0.5}
                    max={24}
                    step={0.5}
                    value={raw.hoursPerDay}
                    onChange={(e) => handleFieldChange('hoursPerDay', e.target.value)}
                    aria-invalid={Boolean(errors.hoursPerDay)}
                    className={`h-10 w-28 shrink-0 rounded-md border px-3 font-mono text-sm tabular-nums text-ink bg-canvas ${
                      errors.hoursPerDay
                        ? 'border-error bg-error-tint'
                        : 'border-line-strong focus:border-forest'
                    }`}
                  />
                  <input
                    type="range"
                    min={0.5}
                    max={24}
                    step={0.5}
                    value={activeInputs.hoursPerDay}
                    onChange={(e) => handleFieldChange('hoursPerDay', e.target.value)}
                    aria-label="Operating hours per day slider"
                    className="vf-slider"
                  />
                </div>
                {errors.hoursPerDay && (
                  <p className="mt-1 text-xs font-medium text-error">Error: {errors.hoursPerDay}</p>
                )}
              </div>

              {/* WUE */}
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <label htmlFor="calc-wue" className="text-sm font-medium text-ink">
                    Water Usage Effectiveness (WUE)
                  </label>
                  <span className="font-mono text-xs text-ink-muted">L/kWh (0–10)</span>
                </div>
                <div className="mt-1.5 flex items-center gap-3">
                  <input
                    id="calc-wue"
                    type="number"
                    min={0}
                    max={10}
                    step={0.05}
                    value={raw.wue}
                    onChange={(e) => handleFieldChange('wue', e.target.value)}
                    aria-invalid={Boolean(errors.wue)}
                    className={`h-10 w-28 shrink-0 rounded-md border px-3 font-mono text-sm tabular-nums text-ink bg-canvas ${
                      errors.wue
                        ? 'border-error bg-error-tint'
                        : 'border-line-strong focus:border-forest'
                    }`}
                  />
                  <input
                    type="range"
                    min={0}
                    max={4}
                    step={0.05}
                    value={Math.min(4, activeInputs.wue)}
                    onChange={(e) => handleFieldChange('wue', e.target.value)}
                    aria-label="WUE slider"
                    className="vf-slider vf-slider-hydro"
                  />
                </div>
                {errors.wue && (
                  <p className="mt-1 text-xs font-medium text-error">Error: {errors.wue}</p>
                )}
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {WUE_BENCHMARKS.map((b) => (
                    <button
                      key={b.label}
                      type="button"
                      onClick={() => handleFieldChange('wue', b.value.toFixed(2))}
                      className="rounded border border-line bg-alabaster px-2 py-1 text-[11px] text-ink-secondary hover:border-hydro hover:text-hydro-dark"
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Derived Load Sanity Readout */}
            <div className="mt-6 border-t border-line pt-5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-ink-muted">Derived average IT power per server</span>
                <span className="font-mono font-medium text-ink tabular-nums">
                  {formatNum(result.wattsPerServer, 1)} W/server
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs">
                <span className="text-ink-muted">Daily IT equipment energy</span>
                <span className="font-mono font-medium text-ink tabular-nums">
                  {formatNum(result.dailyItEnergyKwh, 0)} kWh/day
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs">
                <span className="text-ink-muted">Annual IT equipment energy (365 d)</span>
                <span className="font-mono font-medium text-ink tabular-nums">
                  {formatNum(result.annualItEnergyKwh / 1000, 1)} MWh/year
                </span>
              </div>
              {powerDensityNote && (
                <p className="mt-3 rounded-md border border-caution-line bg-caution-tint p-3 text-xs leading-relaxed text-caution">
                  Note: {powerDensityNote}
                </p>
              )}
              {hasErrors && (
                <p className="mt-3 rounded-md border border-error-line bg-error-tint p-3 text-xs leading-relaxed text-error">
                  Showing outputs from the last valid input set. Resolve highlighted fields above to
                  update calculations.
                </p>
              )}
            </div>
          </div>

          {/* Right: Outputs & Visualizations */}
          <div className="space-y-8 lg:col-span-7">
            {/* Primary 3 Consumption Readouts */}
            <div className="grid grid-cols-1 gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-3">
              <div className="bg-canvas p-6">
                <p className="text-xs font-medium text-ink-muted">Daily water consumption</p>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="font-mono text-2xl font-semibold text-ink tabular-nums sm:text-3xl">
                    {dailyFormatted.value}
                  </span>
                  <span className="font-mono text-xs text-hydro">{dailyFormatted.unit}/day</span>
                </div>
                <p className="mt-2 font-mono text-xs text-ink-muted tabular-nums">
                  {formatNum(result.dailyWaterLiters, 0)} L · {formatNum(result.dailyWaterM3, 2)} m³
                </p>
              </div>

              <div className="bg-canvas p-6">
                <p className="text-xs font-medium text-ink-muted">Monthly water (30 days)</p>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="font-mono text-2xl font-semibold text-ink tabular-nums sm:text-3xl">
                    {monthlyFormatted.value}
                  </span>
                  <span className="font-mono text-xs text-hydro">{monthlyFormatted.unit}/mo</span>
                </div>
                <p className="mt-2 font-mono text-xs text-ink-muted tabular-nums">
                  {formatNum(result.monthlyWaterLiters, 0)} L ·{' '}
                  {formatNum(result.monthlyWaterM3, 1)} m³
                </p>
              </div>

              <div className="bg-hydro-tint p-6">
                <p className="text-xs font-medium text-hydro-dark">Annual water (365 days)</p>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="font-mono text-2xl font-semibold text-ink tabular-nums sm:text-3xl">
                    {annualFormatted.value}
                  </span>
                  <span className="font-mono text-xs text-hydro-dark">
                    {annualFormatted.unit}/yr
                  </span>
                </div>
                <p className="mt-2 font-mono text-xs text-ink-secondary tabular-nums">
                  {formatNum(result.annualWaterLiters, 0)} L ·{' '}
                  {formatNum(result.annualWaterM3, 0)} m³
                </p>
              </div>
            </div>

            {/* Per-server & Contextual Scale */}
            <div className="grid grid-cols-1 gap-6 rounded-md border border-line bg-alabaster p-6 sm:grid-cols-3">
              <div>
                <p className="text-xs text-ink-muted">Water per server</p>
                <p className="mt-1 font-mono text-lg font-semibold text-ink tabular-nums">
                  {formatNum(result.litersPerServerDay, 2)}{' '}
                  <span className="text-xs font-normal text-ink-muted">L/(server·day)</span>
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Olympic-pool scale</p>
                <p className="mt-1 font-mono text-lg font-semibold text-ink tabular-nums">
                  {formatNum(result.olympicPoolsEquivalent, 2)}{' '}
                  <span className="text-xs font-normal text-ink-muted">pools/year</span>
                </p>
                <p className="mt-0.5 text-[11px] text-ink-muted">
                  At {formatNum(OLYMPIC_POOL_LITERS / 1000)} m³ per pool
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Household-day scale</p>
                <p className="mt-1 font-mono text-lg font-semibold text-ink tabular-nums">
                  {formatNum(result.householdDaysEquivalent, 0)}{' '}
                  <span className="text-xs font-normal text-ink-muted">days/year</span>
                </p>
                <p className="mt-0.5 text-[11px] text-ink-muted">
                  Illustrative {HOUSEHOLD_LITERS_PER_DAY} L/household-day
                </p>
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              <div className="rounded-md border border-line bg-canvas p-5">
                <h3 className="font-display text-sm font-semibold text-ink">
                  Cumulative Annual Water Use
                </h3>
                <p className="mt-0.5 text-xs text-ink-muted">
                  30-day intervals (M12 adjusted to 365-day year total)
                </p>
                <div className="mt-4">
                  <ChartCanvas
                    config={cumulativeChartConfig}
                    heightClass="h-60"
                    ariaLabel="Bar chart of cumulative water consumption in megalitres across 12 months"
                  />
                </div>
              </div>

              <div className="rounded-md border border-line bg-canvas p-5">
                <h3 className="font-display text-sm font-semibold text-ink">
                  Sensitivity to Onsite WUE
                </h3>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Annual water at {formatNum(activeInputs.itPowerKw, 0)} kW ·{' '}
                  {activeInputs.hoursPerDay} h/day across WUE 0.00–3.50
                </p>
                <div className="mt-4">
                  <ChartCanvas
                    config={sensitivityChartConfig}
                    heightClass="h-60"
                    ariaLabel="Line chart showing how annual water consumption scales linearly with WUE from 0 to 3.5 L/kWh"
                  />
                </div>
              </div>
            </div>

            {/* Formula Transparency */}
            <div className="rounded-md border border-line bg-canvas p-6">
              <h3 className="font-display text-sm font-semibold text-ink">
                Equations &amp; Substituted Values
              </h3>
              <div className="mt-4 space-y-2.5 font-mono text-xs text-ink-secondary">
                <p>
                  <span className="text-ink">E_daily</span> = P_IT × h ={' '}
                  {formatNum(activeInputs.itPowerKw, 1)} kW × {activeInputs.hoursPerDay} h ={' '}
                  <span className="font-medium text-ink tabular-nums">
                    {formatNum(result.dailyItEnergyKwh, 1)} kWh/day
                  </span>
                </p>
                <p>
                  <span className="text-ink">W_daily</span> = E_daily × WUE ={' '}
                  {formatNum(result.dailyItEnergyKwh, 1)} kWh × {activeInputs.wue.toFixed(2)} L/kWh
                  ={' '}
                  <span className="font-medium text-ink tabular-nums">
                    {formatNum(result.dailyWaterLiters, 0)} L/day
                  </span>
                </p>
                <p>
                  <span className="text-ink">W_monthly</span> = W_daily × 30 ={' '}
                  <span className="font-medium text-ink tabular-nums">
                    {formatNum(result.monthlyWaterLiters, 0)} L
                  </span>{' '}
                  | <span className="text-ink">W_annual</span> = W_daily × 365 ={' '}
                  <span className="font-medium text-ink tabular-nums">
                    {formatNum(result.annualWaterLiters, 0)} L
                  </span>
                </p>
              </div>
              <p className="mt-4 border-t border-line pt-3 text-xs leading-relaxed text-ink-muted">
                Assumption boundary: Calculates <strong>onsite (direct) WUE</strong> assuming steady
                average IT power and WUE across the year. Seasonal weather variation, evaporation
                cycles, and indirect water consumed during upstream electricity generation are not
                included here.
              </p>

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('comparison')}
                  className="inline-flex h-10 items-center gap-1.5 rounded-md bg-forest px-4 text-xs font-medium text-white hover:bg-forest-dark"
                >
                  <span>Compare cooling systems at this load</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="inline-flex h-10 items-center gap-1.5 rounded-md border border-line-strong px-4 text-xs font-medium text-ink hover:bg-surface"
                >
                  <span>Open Efficiency Dashboard</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
