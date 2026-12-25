import React, { useMemo, useState } from 'react';
import { ChartConfiguration } from 'chart.js';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import {
  CHART_COLORS,
  DEFAULT_CHANNEL_GEOMETRY,
  DEFAULT_NADES_PARAMS,
  FLUID_REFERENCES,
  ILLUSTRATIVE_NADES_EA_OVER_R,
} from '../data/scientificData';
import { ChannelGeometry, NadesParams } from '../types/viridiflux';
import {
  estimateViscosityAtTemp,
  evaluateFluidHeatTransfer,
  formatNum,
  getWaterBaseline,
} from '../utils/calculations';
import { ChartCanvas } from '../components/ChartCanvas';

// Logarithmic slider mapping for viscosity (0.5 to 350 mPa·s)
const VISC_MIN = 0.5;
const VISC_MAX = 350;
const viscToSlider = (v: number) =>
  (Math.log10(Math.min(VISC_MAX, Math.max(VISC_MIN, v))) - Math.log10(VISC_MIN)) /
  (Math.log10(VISC_MAX) - Math.log10(VISC_MIN));
const sliderToVisc = (t: number) => {
  const val = Math.pow(
    10,
    Math.log10(VISC_MIN) + t * (Math.log10(VISC_MAX) - Math.log10(VISC_MIN))
  );
  if (val < 5) return Number(val.toFixed(2));
  if (val < 50) return Number(val.toFixed(1));
  return Math.round(val);
};

export const NadesSimulatorPage: React.FC = () => {
  const [params, setParams] = useState<NadesParams>(DEFAULT_NADES_PARAMS);
  const [geometry, setGeometry] = useState<ChannelGeometry>(DEFAULT_CHANNEL_GEOMETRY);
  const [referenceId, setReferenceId] = useState<string>('water');
  const [showGeometry, setShowGeometry] = useState(false);

  const selectedReference = useMemo(
    () => FLUID_REFERENCES.find((f) => f.id === referenceId) ?? FLUID_REFERENCES[0],
    [referenceId]
  );

  const waterBaseline = useMemo(() => getWaterBaseline(geometry), [geometry]);

  const nadesResult = useMemo(
    () =>
      evaluateFluidHeatTransfer(params, geometry, ILLUSTRATIVE_NADES_EA_OVER_R, {
        htcWm2K: waterBaseline.htcWm2K,
        pumpingPowerW: waterBaseline.pumpingPowerW,
      }),
    [params, geometry, waterBaseline]
  );

  const referenceResult = useMemo(
    () =>
      evaluateFluidHeatTransfer(
        {
          thermalConductivity: selectedReference.thermalConductivity,
          specificHeat: selectedReference.specificHeat,
          viscosityAt25: selectedReference.viscosityAt25,
          density: selectedReference.density,
          operatingTempC: 25,
        },
        geometry,
        selectedReference.eaOverR,
        {
          htcWm2K: waterBaseline.htcWm2K,
          pumpingPowerW: waterBaseline.pumpingPowerW,
        }
      ),
    [selectedReference, geometry, waterBaseline]
  );

  const seedFromReference = (id: string) => {
    const ref = FLUID_REFERENCES.find((f) => f.id === id);
    if (!ref) return;
    setParams({
      thermalConductivity: ref.thermalConductivity,
      specificHeat: ref.specificHeat,
      viscosityAt25: ref.viscosityAt25,
      density: ref.density,
      operatingTempC: 25,
    });
  };

  const clampUpdate = (key: keyof NadesParams, value: number, min: number, max: number) => {
    if (!Number.isFinite(value)) return;
    setParams((prev) => ({ ...prev, [key]: Math.min(max, Math.max(min, value)) }));
  };

  const updateGeometry = (key: keyof ChannelGeometry, value: number, min: number, max: number) => {
    if (!Number.isFinite(value)) return;
    setGeometry((prev) => ({ ...prev, [key]: Math.min(max, Math.max(min, value)) }));
  };

  // Chart 1: Normalized comparison vs. Selected Validated Reference (= 100%)
  const comparisonChartConfig = useMemo<ChartConfiguration<'bar'>>(() => {
    const pct = (a: number, b: number) => (b > 0 ? Number(((a / b) * 100).toFixed(1)) : 0);
    const kPct = pct(params.thermalConductivity, selectedReference.thermalConductivity);
    const cpPct = pct(params.specificHeat, selectedReference.specificHeat);
    const cvPct = pct(
      nadesResult.volumetricHeatCapacityMJ,
      referenceResult.volumetricHeatCapacityMJ
    );
    const htcPct = pct(nadesResult.htcWm2K, referenceResult.htcWm2K);
    const moPct = pct(
      nadesResult.mouromtseffTurbulentNorm,
      referenceResult.mouromtseffTurbulentNorm
    );

    return {
      type: 'bar',
      data: {
        labels: [
          'Thermal cond. (k)',
          'Specific heat (cp)',
          'Vol. heat cap. (ρ·cp)',
          'Convective h',
          'Turbulent Mo index',
        ],
        datasets: [
          {
            label: `${selectedReference.shortName} (Reference = 100%)`,
            data: [100, 100, 100, 100, 100],
            backgroundColor: CHART_COLORS.slateLight,
            borderColor: CHART_COLORS.slate,
            borderWidth: 1,
            borderRadius: 2,
          },
          {
            label: `Hypothetical Input at ${params.operatingTempC} °C`,
            data: [kPct, cpPct, cvPct, htcPct, moPct],
            backgroundColor: CHART_COLORS.caution,
            borderRadius: 2,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        plugins: {
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: ${formatNum(Number(ctx.parsed.x), 1)}%`,
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: CHART_COLORS.grid },
            ticks: {
              color: CHART_COLORS.tick,
              callback: (v) => `${v}%`,
            },
            title: {
              display: true,
              text: `Relative to ${selectedReference.shortName} at 25 °C (%)`,
              color: CHART_COLORS.tick,
              font: { size: 11 },
            },
          },
          y: {
            grid: { display: false },
            ticks: { color: CHART_COLORS.tick },
          },
        },
      },
    };
  }, [params, selectedReference, nadesResult, referenceResult]);

  // Chart 2: Illustrative temperature sweep (15–65 °C) for viscosity and Reynolds number
  const tempSweepConfig = useMemo<ChartConfiguration<'line'>>(() => {
    const temps = [15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65];
    const viscosities = temps.map((t) =>
      Number(
        estimateViscosityAtTemp(params.viscosityAt25, t, ILLUSTRATIVE_NADES_EA_OVER_R).toFixed(2)
      )
    );
    const reynoldsVals = temps.map((t) =>
      Math.round(
        evaluateFluidHeatTransfer(
          { ...params, operatingTempC: t },
          geometry,
          ILLUSTRATIVE_NADES_EA_OVER_R
        ).reynolds
      )
    );

    return {
      type: 'line',
      data: {
        labels: temps.map((t) => `${t}°C`),
        datasets: [
          {
            label: 'Estimated Viscosity μ(T) [mPa·s] — Illustrative',
            data: viscosities,
            borderColor: CHART_COLORS.caution,
            backgroundColor: 'rgba(154, 101, 22, 0.08)',
            borderWidth: 2,
            borderDash: [6, 4],
            tension: 0.25,
            yAxisID: 'y',
            pointRadius: temps.map((t) => (t === Math.round(params.operatingTempC) ? 5 : 2.5)),
            pointBackgroundColor: CHART_COLORS.caution,
          },
          {
            label: 'Reynolds Number (Re)',
            data: reynoldsVals,
            borderColor: CHART_COLORS.hydro,
            borderWidth: 2,
            tension: 0.25,
            yAxisID: 'y1',
            pointRadius: 2.5,
            pointBackgroundColor: CHART_COLORS.hydro,
          },
        ],
      },
      options: {
        interaction: { mode: 'index', intersect: false },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: CHART_COLORS.tick },
          },
          y: {
            type: 'linear',
            position: 'left',
            beginAtZero: true,
            grid: { color: CHART_COLORS.grid },
            ticks: { color: CHART_COLORS.caution },
            title: {
              display: true,
              text: 'Viscosity (mPa·s)',
              color: CHART_COLORS.caution,
              font: { size: 11 },
            },
          },
          y1: {
            type: 'linear',
            position: 'right',
            beginAtZero: true,
            grid: { drawOnChartArea: false },
            ticks: { color: CHART_COLORS.hydro },
            title: {
              display: true,
              text: 'Reynolds Number (Re)',
              color: CHART_COLORS.hydro,
              font: { size: 11 },
            },
          },
        },
      },
    };
  }, [params, geometry]);

  return (
    <div className="bg-canvas">
      {/* Page Header */}
      <section className="border-b border-line bg-alabaster">
        <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-3xl">
              <p className="text-xs font-medium text-forest">
                Module 03 · Exploratory Thermophysical Screening
              </p>
              <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                NADES Research Simulator
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
                Explore how hypothetical thermophysical properties of Natural Deep Eutectic
                Solvents (NADES) affect flow rate, convective heat transfer, and hydraulic pumping
                power in a simplified single-tube test channel—benchmarked against published
                reference fluids.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setParams(DEFAULT_NADES_PARAMS);
                setGeometry(DEFAULT_CHANNEL_GEOMETRY);
              }}
              className="inline-flex h-10 items-center gap-2 self-start rounded-md border border-line-strong bg-canvas px-3.5 text-xs font-medium text-ink whitespace-nowrap hover:bg-surface sm:self-auto"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Simulator</span>
            </button>
          </div>

          {/* Explicit Provenance Legend (Text-first, no pills, no thick left bars) */}
          <div className="mt-6 grid grid-cols-1 gap-4 rounded-md border border-line bg-canvas p-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold text-caution">
                Hypothetical Simulation Inputs (Amber-shaded controls &amp; dashed curves)
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                User-adjusted values for exploratory screening. They do <strong>not</strong>{' '}
                represent experimentally validated data-centre performance or certified coolant
                formulations.
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-hydro-dark">
                Published Reference Baselines (Neutral/slate-blue datasets)
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                Approximate thermophysical values near 25 °C from NIST/IAPWS, ASHRAE, and
                peer-reviewed DES literature. Early-stage laboratory DES entries are explicitly
                noted as not commercially validated for IT cooling.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl space-y-10 px-5 py-10 sm:px-8">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left: Hypothetical Input Controls */}
          <div className="rounded-md border border-caution-line bg-caution-tint/50 p-6 lg:col-span-5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-ink">
                Hypothetical Fluid Properties
              </h2>
              <span className="text-[11px] font-medium text-caution">User-defined</span>
            </div>
            <p className="mt-1 text-xs text-ink-secondary">
              Adjust properties independently or seed sliders from a literature baseline below.
            </p>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {FLUID_REFERENCES.filter((f) => f.provenanceKind === 'literature-lab').map((ref) => (
                <button
                  key={ref.id}
                  type="button"
                  onClick={() => seedFromReference(ref.id)}
                  className="rounded border border-caution-line bg-canvas px-2.5 py-1 text-[11px] font-medium text-ink-secondary hover:border-caution hover:text-ink"
                >
                  Load {ref.shortName}
                </button>
              ))}
              <button
                type="button"
                onClick={() => seedFromReference('dielectric-pao')}
                className="rounded border border-caution-line bg-canvas px-2.5 py-1 text-[11px] font-medium text-ink-secondary hover:border-caution hover:text-ink"
              >
                Load Dielectric Oil
              </button>
            </div>

            <div className="mt-6 space-y-5 border-t border-caution-line pt-5">
              {/* Thermal conductivity */}
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <label htmlFor="nades-k" className="text-xs font-medium text-ink">
                    Thermal conductivity (k)
                  </label>
                  <span className="font-mono text-xs text-ink-muted">W/(m·K) · 0.10–0.80</span>
                </div>
                <div className="mt-1.5 flex items-center gap-3">
                  <input
                    id="nades-k"
                    type="number"
                    min={0.1}
                    max={0.8}
                    step={0.01}
                    value={params.thermalConductivity}
                    onChange={(e) =>
                      clampUpdate('thermalConductivity', Number(e.target.value), 0.1, 0.8)
                    }
                    className="h-9 w-24 shrink-0 rounded border border-line-strong bg-canvas px-2.5 font-mono text-xs tabular-nums text-ink"
                  />
                  <input
                    type="range"
                    min={0.1}
                    max={0.8}
                    step={0.01}
                    value={params.thermalConductivity}
                    onChange={(e) =>
                      clampUpdate('thermalConductivity', Number(e.target.value), 0.1, 0.8)
                    }
                    aria-label="Thermal conductivity slider"
                    className="vf-slider"
                  />
                </div>
              </div>

              {/* Specific heat capacity */}
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <label htmlFor="nades-cp" className="text-xs font-medium text-ink">
                    Specific heat capacity (c_p)
                  </label>
                  <span className="font-mono text-xs text-ink-muted">kJ/(kg·K) · 1.20–4.50</span>
                </div>
                <div className="mt-1.5 flex items-center gap-3">
                  <input
                    id="nades-cp"
                    type="number"
                    min={1.2}
                    max={4.5}
                    step={0.05}
                    value={params.specificHeat}
                    onChange={(e) => clampUpdate('specificHeat', Number(e.target.value), 1.2, 4.5)}
                    className="h-9 w-24 shrink-0 rounded border border-line-strong bg-canvas px-2.5 font-mono text-xs tabular-nums text-ink"
                  />
                  <input
                    type="range"
                    min={1.2}
                    max={4.5}
                    step={0.05}
                    value={params.specificHeat}
                    onChange={(e) => clampUpdate('specificHeat', Number(e.target.value), 1.2, 4.5)}
                    aria-label="Specific heat capacity slider"
                    className="vf-slider"
                  />
                </div>
              </div>

              {/* Dynamic viscosity at 25 °C (log slider) */}
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <label htmlFor="nades-mu" className="text-xs font-medium text-ink">
                    Dynamic viscosity at 25 °C (μ₂₅)
                  </label>
                  <span className="font-mono text-xs text-ink-muted">mPa·s · 0.5–350 (log)</span>
                </div>
                <div className="mt-1.5 flex items-center gap-3">
                  <input
                    id="nades-mu"
                    type="number"
                    min={VISC_MIN}
                    max={VISC_MAX}
                    step="any"
                    value={params.viscosityAt25}
                    onChange={(e) =>
                      clampUpdate('viscosityAt25', Number(e.target.value), VISC_MIN, VISC_MAX)
                    }
                    className="h-9 w-24 shrink-0 rounded border border-line-strong bg-canvas px-2.5 font-mono text-xs tabular-nums text-ink"
                  />
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.005}
                    value={viscToSlider(params.viscosityAt25)}
                    onChange={(e) =>
                      clampUpdate(
                        'viscosityAt25',
                        sliderToVisc(Number(e.target.value)),
                        VISC_MIN,
                        VISC_MAX
                      )
                    }
                    aria-label="Dynamic viscosity logarithmic slider"
                    className="vf-slider"
                  />
                </div>
                <p className="mt-1 text-[11px] text-ink-muted">
                  Neat NADES often exhibit high viscosity (50–300+ mPa·s at 25 °C); hydration lowers
                  viscosity sharply.
                </p>
              </div>

              {/* Density */}
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <label htmlFor="nades-rho" className="text-xs font-medium text-ink">
                    Density (ρ)
                  </label>
                  <span className="font-mono text-xs text-ink-muted">kg/m³ · 750–1,450</span>
                </div>
                <div className="mt-1.5 flex items-center gap-3">
                  <input
                    id="nades-rho"
                    type="number"
                    min={750}
                    max={1450}
                    step={10}
                    value={params.density}
                    onChange={(e) => clampUpdate('density', Number(e.target.value), 750, 1450)}
                    className="h-9 w-24 shrink-0 rounded border border-line-strong bg-canvas px-2.5 font-mono text-xs tabular-nums text-ink"
                  />
                  <input
                    type="range"
                    min={750}
                    max={1450}
                    step={10}
                    value={params.density}
                    onChange={(e) => clampUpdate('density', Number(e.target.value), 750, 1450)}
                    aria-label="Density slider"
                    className="vf-slider"
                  />
                </div>
              </div>

              {/* Operating temperature */}
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <label htmlFor="nades-temp" className="text-xs font-medium text-ink">
                    Operating temperature (T_op)
                  </label>
                  <span className="font-mono text-xs text-ink-muted">°C · 15–65</span>
                </div>
                <div className="mt-1.5 flex items-center gap-3">
                  <input
                    id="nades-temp"
                    type="number"
                    min={15}
                    max={65}
                    step={1}
                    value={params.operatingTempC}
                    onChange={(e) => clampUpdate('operatingTempC', Number(e.target.value), 15, 65)}
                    className="h-9 w-24 shrink-0 rounded border border-line-strong bg-canvas px-2.5 font-mono text-xs tabular-nums text-ink"
                  />
                  <input
                    type="range"
                    min={15}
                    max={65}
                    step={1}
                    value={params.operatingTempC}
                    onChange={(e) => clampUpdate('operatingTempC', Number(e.target.value), 15, 65)}
                    aria-label="Operating temperature slider"
                    className="vf-slider vf-slider-hydro"
                  />
                </div>
                <p className="mt-1 font-mono text-[11px] text-ink-secondary tabular-nums">
                  Illustrative μ({params.operatingTempC} °C) ≈{' '}
                  {formatNum(nadesResult.effectiveViscosityMPaS, 2)} mPa·s (Arrhenius E_a/R ={' '}
                  {ILLUSTRATIVE_NADES_EA_OVER_R} K)
                </p>
              </div>
            </div>

            {/* Reference Baseline Selector */}
            <div className="mt-6 border-t border-caution-line pt-5">
              <label htmlFor="ref-fluid" className="block text-xs font-semibold text-hydro-dark">
                Compare against published baseline (25 °C)
              </label>
              <select
                id="ref-fluid"
                value={referenceId}
                onChange={(e) => setReferenceId(e.target.value)}
                className="mt-1.5 h-10 w-full rounded border border-line-strong bg-canvas px-3 text-xs font-medium text-ink"
              >
                {FLUID_REFERENCES.map((ref) => (
                  <option key={ref.id} value={ref.id}>
                    {ref.name}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-[11px] text-ink-secondary">
                {selectedReference.provenance} · {selectedReference.electricalNote}
              </p>
            </div>

            {/* Collapsible Simplified Test-Channel Geometry */}
            <div className="mt-5 border-t border-caution-line pt-4">
              <button
                type="button"
                onClick={() => setShowGeometry((prev) => !prev)}
                className="flex w-full items-center justify-between text-left text-xs font-medium text-ink"
                aria-expanded={showGeometry}
              >
                <span>
                  Benchmark channel: {geometry.heatLoadKw} kW · ΔT {geometry.deltaTK} K · D ={' '}
                  {geometry.diameterMm} mm · L = {geometry.lengthM} m
                </span>
                {showGeometry ? (
                  <ChevronUp className="h-4 w-4 shrink-0 text-ink-muted" />
                ) : (
                  <ChevronDown className="h-4 w-4 shrink-0 text-ink-muted" />
                )}
              </button>
              {showGeometry && (
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="geo-q" className="block text-[11px] text-ink-muted">
                      Heat load Q̇ (kW)
                    </label>
                    <input
                      id="geo-q"
                      type="number"
                      min={1}
                      max={100}
                      step={1}
                      value={geometry.heatLoadKw}
                      onChange={(e) =>
                        updateGeometry('heatLoadKw', Number(e.target.value), 1, 100)
                      }
                      className="mt-1 h-9 w-full rounded border border-line-strong bg-canvas px-2 font-mono text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="geo-dt" className="block text-[11px] text-ink-muted">
                      Temp rise ΔT (K)
                    </label>
                    <input
                      id="geo-dt"
                      type="number"
                      min={2}
                      max={25}
                      step={1}
                      value={geometry.deltaTK}
                      onChange={(e) => updateGeometry('deltaTK', Number(e.target.value), 2, 25)}
                      className="mt-1 h-9 w-full rounded border border-line-strong bg-canvas px-2 font-mono text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="geo-d" className="block text-[11px] text-ink-muted">
                      Diameter D_h (mm)
                    </label>
                    <input
                      id="geo-d"
                      type="number"
                      min={4}
                      max={40}
                      step={1}
                      value={geometry.diameterMm}
                      onChange={(e) =>
                        updateGeometry('diameterMm', Number(e.target.value), 4, 40)
                      }
                      className="mt-1 h-9 w-full rounded border border-line-strong bg-canvas px-2 font-mono text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="geo-l" className="block text-[11px] text-ink-muted">
                      Loop length L (m)
                    </label>
                    <input
                      id="geo-l"
                      type="number"
                      min={1}
                      max={50}
                      step={1}
                      value={geometry.lengthM}
                      onChange={(e) => updateGeometry('lengthM', Number(e.target.value), 1, 50)}
                      className="mt-1 h-9 w-full rounded border border-line-strong bg-canvas px-2 font-mono text-xs tabular-nums"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Derived Heat-Transfer Readouts & Charts */}
          <div className="space-y-8 lg:col-span-7">
            {/* Key Derived Metrics */}
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-3">
              <div className="bg-canvas p-5">
                <p className="text-[11px] font-medium text-ink-muted">Convective coefficient (h)</p>
                <p className="mt-1.5 font-mono text-xl font-semibold text-ink tabular-nums sm:text-2xl">
                  {formatNum(nadesResult.htcWm2K, 0)}
                  <span className="ml-1 text-xs font-normal text-ink-muted">W/(m²·K)</span>
                </p>
                <p className="mt-1 font-mono text-[11px] text-ink-muted tabular-nums">
                  {(nadesResult.htcRatioToWater * 100).toFixed(1)}% of water (25 °C)
                </p>
              </div>

              <div className="bg-canvas p-5">
                <p className="text-[11px] font-medium text-ink-muted">Required flow rate (V̇)</p>
                <p className="mt-1.5 font-mono text-xl font-semibold text-ink tabular-nums sm:text-2xl">
                  {formatNum(nadesResult.volumetricFlowLpm, 2)}
                  <span className="ml-1 text-xs font-normal text-ink-muted">L/min</span>
                </p>
                <p className="mt-1 font-mono text-[11px] text-ink-muted tabular-nums">
                  ṁ = {formatNum(nadesResult.massFlowKgS, 3)} kg/s · v ={' '}
                  {formatNum(nadesResult.velocityMs, 2)} m/s
                </p>
              </div>

              <div className="bg-canvas p-5">
                <p className="text-[11px] font-medium text-ink-muted">Ideal pumping power</p>
                <p className="mt-1.5 font-mono text-xl font-semibold text-ink tabular-nums sm:text-2xl">
                  {formatNum(nadesResult.pumpingPowerW, nadesResult.pumpingPowerW >= 100 ? 0 : 1)}
                  <span className="ml-1 text-xs font-normal text-ink-muted">W</span>
                </p>
                <p className="mt-1 font-mono text-[11px] text-ink-muted tabular-nums">
                  ΔP = {formatNum(nadesResult.pressureDropKpa, 1)} kPa (
                  {formatNum(nadesResult.pumpingRatioToWater, 2)}× water)
                </p>
              </div>

              <div className="bg-alabaster p-5">
                <p className="text-[11px] font-medium text-ink-muted">Reynolds number (Re)</p>
                <p className="mt-1.5 font-mono text-lg font-semibold text-ink tabular-nums">
                  {formatNum(nadesResult.reynolds, 0)}
                </p>
                <p className="mt-1 text-[11px] font-medium text-ink-secondary">
                  Regime: {nadesResult.flowRegime}
                </p>
              </div>

              <div className="bg-alabaster p-5">
                <p className="text-[11px] font-medium text-ink-muted">Prandtl / Nusselt</p>
                <p className="mt-1.5 font-mono text-lg font-semibold text-ink tabular-nums">
                  {formatNum(nadesResult.prandtl, 1)}{' '}
                  <span className="text-xs font-normal text-ink-muted">/</span>{' '}
                  {formatNum(nadesResult.nusselt, 2)}
                </p>
                <p className="mt-1 text-[11px] text-ink-muted">Pr (dimensionless) / Nu</p>
              </div>

              <div className="bg-alabaster p-5">
                <p className="text-[11px] font-medium text-ink-muted">Volumetric heat capacity</p>
                <p className="mt-1.5 font-mono text-lg font-semibold text-ink tabular-nums">
                  {formatNum(nadesResult.volumetricHeatCapacityMJ, 2)}
                  <span className="ml-1 text-xs font-normal text-ink-muted">MJ/(m³·K)</span>
                </p>
                <p className="mt-1 font-mono text-[11px] text-ink-muted tabular-nums">
                  α = {formatNum(nadesResult.thermalDiffusivityMm2S, 4)} mm²/s
                </p>
              </div>
            </div>

            {/* Automatic Correlation Validity Caveats */}
            {nadesResult.correlationCaveats.length > 0 && (
              <div className="rounded-md border border-caution-line bg-caution-tint p-4">
                <p className="text-xs font-semibold text-caution">
                  Model Validity &amp; Regime Notes
                </p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs leading-relaxed text-ink-secondary">
                  {nadesResult.correlationCaveats.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Chart 1: Normalized Comparison */}
            <div className="rounded-md border border-line bg-canvas p-5">
              <h3 className="font-display text-sm font-semibold text-ink">
                Relative Thermal Performance vs. {selectedReference.shortName}
              </h3>
              <p className="mt-0.5 text-xs text-ink-muted">
                Values expressed as a percentage of {selectedReference.name} (100% = equal to
                reference). Pumping power is omitted from the bar scale because viscous fluids can
                exceed 1,000% of water; inspect ΔP and W directly in the table below.
              </p>
              <div className="mt-4">
                <ChartCanvas
                  config={comparisonChartConfig}
                  heightClass="h-64"
                  ariaLabel="Horizontal bar chart comparing hypothetical NADES properties relative to selected validated reference fluid"
                />
              </div>
            </div>

            {/* Chart 2: Temperature Sweep */}
            <div className="rounded-md border border-line bg-canvas p-5">
              <h3 className="font-display text-sm font-semibold text-ink">
                Illustrative Temperature Sensitivity (15–65 °C)
              </h3>
              <p className="mt-0.5 text-xs text-ink-muted">
                Dashed curve shows Arrhenius viscosity scaling (E_a/R ={' '}
                {ILLUSTRATIVE_NADES_EA_OVER_R} K) with k and ρ held constant. Higher coolant
                operating temperature lowers viscosity and raises Reynolds number.
              </p>
              <div className="mt-4">
                <ChartCanvas
                  config={tempSweepConfig}
                  heightClass="h-64"
                  ariaLabel="Dual-axis line chart showing illustrative viscosity decrease and Reynolds number increase from 15 to 65 degrees Celsius"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Side-by-Side Provenance Audit Table */}
        <div>
          <h2 className="font-display text-lg font-semibold text-ink">
            Provenance &amp; Property Audit Table
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Explicit separation of hypothetical inputs, validated baseline values, and derived
            simplified-model outputs for {geometry.heatLoadKw} kW across ΔT = {geometry.deltaTK} K.
          </p>

          <div className="mt-4 overflow-x-auto rounded-md border border-line">
            <table className="w-full min-w-[720px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-line bg-alabaster text-ink-muted">
                  <th className="px-4 py-3 font-medium">Property / Output</th>
                  <th className="px-4 py-3 font-medium">Unit</th>
                  <th className="px-4 py-3 font-medium">
                    Hypothetical ({params.operatingTempC} °C)
                  </th>
                  <th className="px-4 py-3 font-medium">{selectedReference.shortName} (25 °C)</th>
                  <th className="px-4 py-3 font-medium">Data Provenance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line bg-canvas">
                <tr>
                  <td className="px-4 py-2.5 font-medium text-ink">Thermal conductivity (k)</td>
                  <td className="px-4 py-2.5 font-mono text-ink-muted">W/(m·K)</td>
                  <td className="px-4 py-2.5 font-mono tabular-nums text-caution">
                    {formatNum(params.thermalConductivity, 3)}
                  </td>
                  <td className="px-4 py-2.5 font-mono tabular-nums text-ink">
                    {formatNum(selectedReference.thermalConductivity, 3)}
                  </td>
                  <td className="px-4 py-2.5 text-ink-secondary">
                    Hypothetical Input / {selectedReference.provenance}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-ink">Specific heat (c_p)</td>
                  <td className="px-4 py-2.5 font-mono text-ink-muted">kJ/(kg·K)</td>
                  <td className="px-4 py-2.5 font-mono tabular-nums text-caution">
                    {formatNum(params.specificHeat, 3)}
                  </td>
                  <td className="px-4 py-2.5 font-mono tabular-nums text-ink">
                    {formatNum(selectedReference.specificHeat, 3)}
                  </td>
                  <td className="px-4 py-2.5 text-ink-secondary">
                    Hypothetical Input / {selectedReference.provenance}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-ink">Dynamic viscosity (μ)</td>
                  <td className="px-4 py-2.5 font-mono text-ink-muted">mPa·s</td>
                  <td className="px-4 py-2.5 font-mono tabular-nums text-caution">
                    {formatNum(nadesResult.effectiveViscosityMPaS, 2)}
                  </td>
                  <td className="px-4 py-2.5 font-mono tabular-nums text-ink">
                    {formatNum(referenceResult.effectiveViscosityMPaS, 2)}
                  </td>
                  <td className="px-4 py-2.5 text-ink-secondary">
                    {params.operatingTempC === 25
                      ? 'Hypothetical Input (25 °C)'
                      : 'Illustrative Arrhenius model from μ₂₅'}{' '}
                    / Published 25 °C
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-ink">Density (ρ)</td>
                  <td className="px-4 py-2.5 font-mono text-ink-muted">kg/m³</td>
                  <td className="px-4 py-2.5 font-mono tabular-nums text-caution">
                    {formatNum(params.density, 0)}
                  </td>
                  <td className="px-4 py-2.5 font-mono tabular-nums text-ink">
                    {formatNum(selectedReference.density, 0)}
                  </td>
                  <td className="px-4 py-2.5 text-ink-secondary">
                    Hypothetical Input / {selectedReference.provenance}
                  </td>
                </tr>
                <tr className="bg-alabaster/60">
                  <td className="px-4 py-2.5 font-medium text-ink">Volumetric flow rate (V̇)</td>
                  <td className="px-4 py-2.5 font-mono text-ink-muted">L/min</td>
                  <td className="px-4 py-2.5 font-mono tabular-nums text-ink">
                    {formatNum(nadesResult.volumetricFlowLpm, 2)}
                  </td>
                  <td className="px-4 py-2.5 font-mono tabular-nums text-ink">
                    {formatNum(referenceResult.volumetricFlowLpm, 2)}
                  </td>
                  <td className="px-4 py-2.5 text-ink-muted">Derived: Q̇ / (ρ · c_p · ΔT)</td>
                </tr>
                <tr className="bg-alabaster/60">
                  <td className="px-4 py-2.5 font-medium text-ink">
                    Convective coefficient (h)
                  </td>
                  <td className="px-4 py-2.5 font-mono text-ink-muted">W/(m²·K)</td>
                  <td className="px-4 py-2.5 font-mono tabular-nums text-ink">
                    {formatNum(nadesResult.htcWm2K, 0)}
                  </td>
                  <td className="px-4 py-2.5 font-mono tabular-nums text-ink">
                    {formatNum(referenceResult.htcWm2K, 0)}
                  </td>
                  <td className="px-4 py-2.5 text-ink-muted">
                    Derived: Nu · k / D_h (simplified tube)
                  </td>
                </tr>
                <tr className="bg-alabaster/60">
                  <td className="px-4 py-2.5 font-medium text-ink">Pressure drop (ΔP)</td>
                  <td className="px-4 py-2.5 font-mono text-ink-muted">kPa</td>
                  <td className="px-4 py-2.5 font-mono tabular-nums text-ink">
                    {formatNum(nadesResult.pressureDropKpa, 2)}
                  </td>
                  <td className="px-4 py-2.5 font-mono tabular-nums text-ink">
                    {formatNum(referenceResult.pressureDropKpa, 2)}
                  </td>
                  <td className="px-4 py-2.5 text-ink-muted">
                    Derived: Darcy–Weisbach (smooth pipe)
                  </td>
                </tr>
                <tr className="bg-alabaster/60">
                  <td className="px-4 py-2.5 font-medium text-ink">Ideal pumping power</td>
                  <td className="px-4 py-2.5 font-mono text-ink-muted">W</td>
                  <td className="px-4 py-2.5 font-mono tabular-nums text-ink">
                    {formatNum(nadesResult.pumpingPowerW, 2)}
                  </td>
                  <td className="px-4 py-2.5 font-mono tabular-nums text-ink">
                    {formatNum(referenceResult.pumpingPowerW, 2)}
                  </td>
                  <td className="px-4 py-2.5 text-ink-muted">
                    Derived: ΔP · V̇ (excludes motor losses)
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Honest Engineering Caveats */}
        <div className="grid grid-cols-1 gap-6 rounded-md border border-line bg-alabaster p-6 md:grid-cols-3">
          <div>
            <h3 className="font-display text-sm font-semibold text-ink">
              Viscosity &amp; Pumping Trade-Off
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
              Many neat NADES have room-temperature viscosities two orders of magnitude above water.
              This forces flow into the laminar regime and raises pumping power unless viscosity is
              lowered via controlled dilution, warmer operating loops, or tailored molar ratios.
            </p>
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold text-ink">
              Electrical Conductivity
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
              Choline-chloride and other ionic NADES are electrically conductive and unsuitable for
              direct immersion of unsealed electronics. Research for bare immersion requires
              non-ionic or hydrophobic dielectric eutectic systems, whereas ionic NADES apply only
              to sealed indirect cold-plate loops.
            </p>
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold text-ink">
              Stability &amp; Compatibility
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
              Before any bio-derived coolant can enter commercial service, long-term testing is
              required for copper/aluminium corrosion, elastomer seal compatibility, hygroscopic
              water uptake, microbial growth, and multi-year thermal cycling stability.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
