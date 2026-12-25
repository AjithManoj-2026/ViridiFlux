import React, { useMemo } from 'react';
import { ChartConfiguration } from 'chart.js';
import { ArrowRight } from 'lucide-react';
import { CHART_COLORS, COOLING_SYSTEMS } from '../data/scientificData';
import {
  CoolingSystemId,
  EstimateTier,
  FacilityConfig,
  PageId,
} from '../types/viridiflux';
import {
  calculateSystemMetrics,
  DAYS_PER_MONTH,
  DAYS_PER_YEAR,
  formatNum,
  getCoolingSystem,
} from '../utils/calculations';
import { ChartCanvas } from '../components/ChartCanvas';

interface DashboardPageProps {
  facility: FacilityConfig;
  onUpdateFacility: (patch: Partial<FacilityConfig>) => void;
  onNavigate: (page: PageId) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  facility,
  onUpdateFacility,
  onNavigate,
}) => {
  const allMetrics = useMemo(
    () =>
      COOLING_SYSTEMS.map((sys) =>
        calculateSystemMetrics(sys, facility, facility.estimateTier)
      ),
    [facility]
  );

  const baseline = useMemo(
    () =>
      calculateSystemMetrics(
        getCoolingSystem(facility.baselineCoolingId),
        facility,
        facility.estimateTier
      ),
    [facility]
  );

  const target = useMemo(
    () =>
      calculateSystemMetrics(
        getCoolingSystem(facility.targetCoolingId),
        facility,
        facility.estimateTier
      ),
    [facility]
  );

  const waterSavingsML = baseline.annualWaterMegaliters - target.annualWaterMegaliters;
  const waterSavingsPct =
    baseline.annualWaterMegaliters > 0
      ? (waterSavingsML / baseline.annualWaterMegaliters) * 100
      : 0;
  const coolingEnergyDeltaMwh = baseline.annualCoolingEnergyMwh - target.annualCoolingEnergyMwh;
  const wueDelta = target.wue - baseline.wue;
  const pueDelta = target.pue - baseline.pue;

  // Chart 1: Annual Water Consumption by Architecture
  const waterBySystemConfig = useMemo<ChartConfiguration<'bar'>>(() => {
    return {
      type: 'bar',
      data: {
        labels: allMetrics.map((m) => m.system.shortName),
        datasets: [
          {
            label: 'Annual Water (ML/yr)',
            data: allMetrics.map((m) => Number(m.annualWaterMegaliters.toFixed(2))),
            backgroundColor: allMetrics.map((m) =>
              m.system.id === target.system.id
                ? CHART_COLORS.forest
                : m.system.id === baseline.system.id
                ? CHART_COLORS.hydro
                : CHART_COLORS.slateLight
            ),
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
            title: { display: true, text: 'ML / year', color: CHART_COLORS.tick, font: { size: 11 } },
          },
        },
      },
    };
  }, [allMetrics, baseline.system.id, target.system.id]);

  // Chart 2: Total Facility Energy Breakdown (Stacked Bar)
  const energyBreakdownConfig = useMemo<ChartConfiguration<'bar'>>(() => {
    return {
      type: 'bar',
      data: {
        labels: allMetrics.map((m) => m.system.shortName),
        datasets: [
          {
            label: 'IT Equipment Load',
            data: allMetrics.map((m) => Number(m.annualItEnergyMwh.toFixed(0))),
            backgroundColor: CHART_COLORS.charcoalSoft,
          },
          {
            label: 'Cooling Energy',
            data: allMetrics.map((m) => Number(m.annualCoolingEnergyMwh.toFixed(0))),
            backgroundColor: CHART_COLORS.forest,
          },
          {
            label: 'Other Overhead (UPS/PDU)',
            data: allMetrics.map((m) => Number(m.annualOtherOverheadMwh.toFixed(0))),
            backgroundColor: CHART_COLORS.slateLight,
          },
        ],
      },
      options: {
        plugins: {
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: ${formatNum(Number(ctx.parsed.y), 0)} MWh/yr`,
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
            title: { display: true, text: 'MWh / year', color: CHART_COLORS.tick, font: { size: 11 } },
          },
        },
      },
    };
  }, [allMetrics]);

  // Chart 3: 12-Month Cumulative Water Trajectory (Baseline vs Target)
  const trajectoryConfig = useMemo<ChartConfiguration<'line'>>(() => {
    const labels = ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10', 'M11', 'M12'];
    const buildSeries = (dailyLiters: number) => {
      let running = 0;
      return labels.map((_, idx) => {
        const days = idx === 11 ? DAYS_PER_YEAR - DAYS_PER_MONTH * 11 : DAYS_PER_MONTH;
        running += (dailyLiters * days) / 1_000_000;
        return Number(running.toFixed(3));
      });
    };

    return {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: `Baseline: ${baseline.system.shortName}`,
            data: buildSeries(baseline.dailyWaterLiters),
            borderColor: CHART_COLORS.hydro,
            backgroundColor: CHART_COLORS.hydroSoft,
            borderWidth: 2,
            borderDash: [5, 4],
            tension: 0,
            pointRadius: 2.5,
          },
          {
            label: `Target: ${target.system.shortName}`,
            data: buildSeries(target.dailyWaterLiters),
            borderColor: CHART_COLORS.forest,
            backgroundColor: CHART_COLORS.forestSoft,
            borderWidth: 2,
            fill: true,
            tension: 0,
            pointRadius: 2.5,
          },
        ],
      },
      options: {
        interaction: { mode: 'index', intersect: false },
        plugins: {
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: ${formatNum(Number(ctx.parsed.y), 2)} ML`,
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
              text: 'Cumulative Water (ML)',
              color: CHART_COLORS.tick,
              font: { size: 11 },
            },
          },
        },
      },
    };
  }, [baseline, target]);

  // Chart 4: WUE vs PUE Trade-off Scatter Plot
  const scatterConfig = useMemo<ChartConfiguration<'scatter'>>(() => {
    const datasets = allMetrics.map((m) => ({
      label: m.system.shortName,
      data: [{ x: Number(m.pue.toFixed(2)), y: Number(m.wue.toFixed(2)) }],
      backgroundColor:
        m.system.id === target.system.id
          ? CHART_COLORS.forest
          : m.system.id === baseline.system.id
          ? CHART_COLORS.hydro
          : CHART_COLORS.charcoalSoft,
      pointRadius: m.system.id === target.system.id || m.system.id === baseline.system.id ? 8 : 6,
      pointHoverRadius: 10,
    }));

    return {
      type: 'scatter',
      data: { datasets },
      options: {
        plugins: {
          tooltip: {
            callbacks: {
              label: (ctx) =>
                `${ctx.dataset.label}: PUE ${ctx.parsed.x}, WUE ${ctx.parsed.y} L/kWh`,
            },
          },
        },
        scales: {
          x: {
            min: 1.0,
            max: 2.1,
            grid: { color: CHART_COLORS.grid },
            ticks: { color: CHART_COLORS.tick },
            title: {
              display: true,
              text: 'PUE (lower = less electricity overhead)',
              color: CHART_COLORS.tick,
              font: { size: 11 },
            },
          },
          y: {
            min: 0,
            max: 3.0,
            grid: { color: CHART_COLORS.grid },
            ticks: { color: CHART_COLORS.tick },
            title: {
              display: true,
              text: 'Onsite WUE, L/kWh (lower = less direct water)',
              color: CHART_COLORS.tick,
              font: { size: 11 },
            },
          },
        },
      },
    };
  }, [allMetrics, baseline.system.id, target.system.id]);

  return (
    <div className="bg-canvas">
      {/* Header & Workspace Toolbar */}
      <section className="border-b border-line bg-alabaster">
        <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-forest">Module 04 · Integrated Metrics</p>
              <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                Efficiency Dashboard
              </h1>
              <p className="mt-2 text-sm text-ink-secondary">
                Active facility:{' '}
                <span className="font-mono font-medium text-ink tabular-nums">
                  {formatNum(facility.itPowerKw, 0)} kW
                </span>{' '}
                · {formatNum(facility.servers, 0)} servers · {facility.hoursPerDay} h/day ·{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('calculator')}
                  className="font-medium text-forest underline decoration-line-strong underline-offset-4 hover:text-forest-dark"
                >
                  Edit in Calculator
                </button>
              </p>
            </div>

            {/* Scenario Controls */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="dash-base" className="block text-[11px] font-medium text-ink-muted">
                  Baseline system
                </label>
                <select
                  id="dash-base"
                  value={facility.baselineCoolingId}
                  onChange={(e) =>
                    onUpdateFacility({ baselineCoolingId: e.target.value as CoolingSystemId })
                  }
                  className="mt-1 h-10 w-full rounded-md border border-line-strong bg-canvas px-2.5 text-xs font-medium text-ink"
                >
                  {COOLING_SYSTEMS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.shortName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="dash-target"
                  className="block text-[11px] font-medium text-ink-muted"
                >
                  Target system
                </label>
                <select
                  id="dash-target"
                  value={facility.targetCoolingId}
                  onChange={(e) =>
                    onUpdateFacility({ targetCoolingId: e.target.value as CoolingSystemId })
                  }
                  className="mt-1 h-10 w-full rounded-md border border-line-strong bg-canvas px-2.5 text-xs font-medium text-ink"
                >
                  {COOLING_SYSTEMS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.shortName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="dash-tier" className="block text-[11px] font-medium text-ink-muted">
                  Estimate tier
                </label>
                <select
                  id="dash-tier"
                  value={facility.estimateTier}
                  onChange={(e) =>
                    onUpdateFacility({ estimateTier: e.target.value as EstimateTier })
                  }
                  className="mt-1 h-10 w-full rounded-md border border-line-strong bg-canvas px-2.5 text-xs font-medium text-ink"
                >
                  <option value="low">Low (Best-case)</option>
                  <option value="mid">Midpoint (Typical)</option>
                  <option value="high">High (Conservative)</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl space-y-8 px-5 py-10 sm:px-8">
        {/* 5 Primary KPIs */}
        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-2 lg:grid-cols-5">
          {/* WUE */}
          <div className="bg-canvas p-5">
            <p className="text-xs font-medium text-ink-muted">Target WUE</p>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-semibold text-ink tabular-nums">
                {target.wue.toFixed(2)}
              </span>
              <span className="font-mono text-xs text-ink-muted">L/kWh</span>
            </div>
            <p className="mt-2 font-mono text-[11px] text-ink-secondary tabular-nums">
              {wueDelta <= 0 ? '' : '+'}
              {wueDelta.toFixed(2)} vs. {baseline.system.shortName}
            </p>
          </div>

          {/* PUE */}
          <div className="bg-canvas p-5">
            <p className="text-xs font-medium text-ink-muted">Target PUE</p>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-semibold text-ink tabular-nums">
                {target.pue.toFixed(2)}
              </span>
              <span className="font-mono text-xs text-ink-muted">ratio</span>
            </div>
            <p className="mt-2 font-mono text-[11px] text-ink-secondary tabular-nums">
              {pueDelta <= 0 ? '' : '+'}
              {pueDelta.toFixed(2)} vs. {baseline.system.shortName}
            </p>
          </div>

          {/* Annual Water Consumption */}
          <div className="bg-canvas p-5">
            <p className="text-xs font-medium text-ink-muted">Annual Water (Target)</p>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-semibold text-ink tabular-nums">
                {formatNum(target.annualWaterMegaliters, 2)}
              </span>
              <span className="font-mono text-xs text-ink-muted">ML/yr</span>
            </div>
            <p className="mt-2 font-mono text-[11px] text-ink-secondary tabular-nums">
              {formatNum(target.annualWaterLiters / 1000, 0)} m³ · Base{' '}
              {formatNum(baseline.annualWaterMegaliters, 2)} ML
            </p>
          </div>

          {/* Potential Water Savings */}
          <div className={`p-5 ${waterSavingsML >= 0 ? 'bg-forest-tint' : 'bg-caution-tint'}`}>
            <p
              className={`text-xs font-medium ${
                waterSavingsML >= 0 ? 'text-forest-dark' : 'text-caution'
              }`}
            >
              {waterSavingsML >= 0 ? 'Est. Water Savings' : 'Est. Water Increase'}
            </p>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-semibold text-ink tabular-nums">
                {formatNum(Math.abs(waterSavingsML), 2)}
              </span>
              <span className="font-mono text-xs text-ink-secondary">ML/yr</span>
            </div>
            <p className="mt-2 font-mono text-[11px] text-ink-secondary tabular-nums">
              {waterSavingsML >= 0
                ? `${formatNum(waterSavingsPct, 1)}% reduction vs. baseline`
                : baseline.annualWaterMegaliters > 0
                ? `${formatNum(Math.abs(waterSavingsPct), 1)}% higher than baseline`
                : 'Baseline is 0.00 L/kWh'}
            </p>
          </div>

          {/* Cooling Energy Requirements */}
          <div className="bg-canvas p-5">
            <p className="text-xs font-medium text-ink-muted">Cooling Energy (Target)</p>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-semibold text-ink tabular-nums">
                {formatNum(target.annualCoolingEnergyMwh, 0)}
              </span>
              <span className="font-mono text-xs text-ink-muted">MWh/yr</span>
            </div>
            <p className="mt-2 font-mono text-[11px] text-ink-secondary tabular-nums">
              {formatNum(target.coolingShareOfTotalPct, 1)}% of total ·{' '}
              {coolingEnergyDeltaMwh >= 0
                ? `−${formatNum(coolingEnergyDeltaMwh, 0)} MWh`
                : `+${formatNum(Math.abs(coolingEnergyDeltaMwh), 0)} MWh`}
            </p>
          </div>
        </div>

        {/* 2x2 Chart Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-md border border-line bg-canvas p-6">
            <h2 className="font-display text-sm font-semibold text-ink">
              Annual Onsite Water by Cooling System
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Baseline ({baseline.system.shortName}) in slate blue · Target (
              {target.system.shortName}) in forest green
            </p>
            <div className="mt-4">
              <ChartCanvas
                config={waterBySystemConfig}
                heightClass="h-64"
                ariaLabel="Bar chart of annual onsite water consumption across four cooling systems"
              />
            </div>
          </div>

          <div className="rounded-md border border-line bg-canvas p-6">
            <h2 className="font-display text-sm font-semibold text-ink">
              Annual Facility Electricity Breakdown
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              IT load ({formatNum(target.annualItEnergyMwh, 0)} MWh/yr) plus illustrative cooling
              and non-cooling overhead
            </p>
            <div className="mt-4">
              <ChartCanvas
                config={energyBreakdownConfig}
                heightClass="h-64"
                ariaLabel="Stacked bar chart of IT load, cooling energy, and other overhead across four cooling systems"
              />
            </div>
          </div>

          <div className="rounded-md border border-line bg-canvas p-6">
            <h2 className="font-display text-sm font-semibold text-ink">
              Cumulative 12-Month Water Trajectory
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Steady-load projection comparing {baseline.system.shortName} against{' '}
              {target.system.shortName}
            </p>
            <div className="mt-4">
              <ChartCanvas
                config={trajectoryConfig}
                heightClass="h-64"
                ariaLabel="Line chart comparing cumulative monthly water consumption of baseline versus target cooling systems"
              />
            </div>
          </div>

          <div className="rounded-md border border-line bg-canvas p-6">
            <h2 className="font-display text-sm font-semibold text-ink">
              Water–Energy Nexus (WUE vs. PUE)
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Lower-left corner indicates both lower direct water and lower electrical overhead (
              {facility.estimateTier} tier)
            </p>
            <div className="mt-4">
              <ChartCanvas
                config={scatterConfig}
                heightClass="h-64"
                ariaLabel="Scatter plot of WUE versus PUE for the four cooling technologies"
              />
            </div>
          </div>
        </div>

        {/* Footer Action & Disclaimer */}
        <div className="flex flex-col gap-4 rounded-md border border-line bg-alabaster p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-3xl text-xs leading-relaxed text-ink-muted">
            <strong className="font-medium text-ink">Interpretation note:</strong> Savings shown
            above are illustrative estimates derived from published {facility.estimateTier}-tier
            literature ranges at constant load. They exclude capital expenditure, retrofit downtime,
            and indirect water from upstream electricity generation. Your custom calculator WUE (
            {facility.wue.toFixed(2)} L/kWh) is tracked independently in the Water Calculator.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('simulator')}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-md border border-line-strong bg-canvas px-4 text-xs font-medium text-ink whitespace-nowrap hover:bg-surface"
          >
            <span>Explore NADES Lab</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
};
