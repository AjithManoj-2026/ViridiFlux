import {
  COOLING_SYSTEMS,
  FLUID_REFERENCES,
  ILLUSTRATIVE_NADES_EA_OVER_R,
} from '../data/scientificData';
import {
  ChannelGeometry,
  CoolingSystemId,
  CoolingSystemSpec,
  EstimateTier,
  FacilityConfig,
  FacilitySystemMetrics,
  FlowRegime,
  HeatTransferResult,
  NadesParams,
  WaterCalculationResult,
} from '../types/viridiflux';

export const DAYS_PER_MONTH = 30;
export const DAYS_PER_YEAR = 365;
export const OLYMPIC_POOL_LITERS = 2_500_000; // World Aquatics 50 m × 25 m × 2 m
export const HOUSEHOLD_LITERS_PER_DAY = 300; // Illustrative benchmark, varies widely by region

export function getCoolingSystem(id: CoolingSystemId): CoolingSystemSpec {
  return COOLING_SYSTEMS.find((s) => s.id === id) ?? COOLING_SYSTEMS[1];
}

export function calculateWaterUsage(
  servers: number,
  itPowerKw: number,
  hoursPerDay: number,
  wue: number
): WaterCalculationResult {
  const safeServers = Math.max(1, servers);
  const safePower = Math.max(0, itPowerKw);
  const safeHours = Math.min(24, Math.max(0, hoursPerDay));
  const safeWue = Math.max(0, wue);

  const dailyItEnergyKwh = safePower * safeHours;
  const annualItEnergyKwh = dailyItEnergyKwh * DAYS_PER_YEAR;
  const dailyWaterLiters = dailyItEnergyKwh * safeWue;
  const monthlyWaterLiters = dailyWaterLiters * DAYS_PER_MONTH;
  const annualWaterLiters = dailyWaterLiters * DAYS_PER_YEAR;

  return {
    dailyItEnergyKwh,
    annualItEnergyKwh,
    dailyWaterLiters,
    monthlyWaterLiters,
    annualWaterLiters,
    dailyWaterM3: dailyWaterLiters / 1000,
    monthlyWaterM3: monthlyWaterLiters / 1000,
    annualWaterM3: annualWaterLiters / 1000,
    annualWaterMegaliters: annualWaterLiters / 1_000_000,
    litersPerServerDay: dailyWaterLiters / safeServers,
    wattsPerServer: (safePower * 1000) / safeServers,
    olympicPoolsEquivalent: annualWaterLiters / OLYMPIC_POOL_LITERS,
    householdDaysEquivalent: annualWaterLiters / HOUSEHOLD_LITERS_PER_DAY,
  };
}

export function calculateSystemMetrics(
  system: CoolingSystemSpec,
  config: Pick<FacilityConfig, 'itPowerKw' | 'hoursPerDay'>,
  tier: EstimateTier
): FacilitySystemMetrics {
  const wue = system.wue[tier];
  const pue = system.pue[tier];
  const coolingRatio = system.coolingOverheadRatio[tier];
  const totalOverheadRatio = Math.max(0, pue - 1);
  // Ensure cooling + non-cooling sum consistently to (PUE - 1)
  const effectiveCoolingRatio = Math.min(coolingRatio, totalOverheadRatio);
  const effectiveOtherRatio = Math.max(0, totalOverheadRatio - effectiveCoolingRatio);

  const dailyItKwh = Math.max(0, config.itPowerKw) * Math.min(24, Math.max(0, config.hoursPerDay));
  const annualItKwh = dailyItKwh * DAYS_PER_YEAR;
  const annualItEnergyMwh = annualItKwh / 1000;
  const annualCoolingEnergyMwh = annualItEnergyMwh * effectiveCoolingRatio;
  const annualOtherOverheadMwh = annualItEnergyMwh * effectiveOtherRatio;
  const annualTotalEnergyMwh = annualItEnergyMwh * pue;

  const dailyWaterLiters = dailyItKwh * wue;
  const monthlyWaterLiters = dailyWaterLiters * DAYS_PER_MONTH;
  const annualWaterLiters = dailyWaterLiters * DAYS_PER_YEAR;

  return {
    system,
    wue,
    pue,
    annualItEnergyMwh,
    annualCoolingEnergyMwh,
    annualOtherOverheadMwh,
    annualTotalEnergyMwh,
    coolingShareOfTotalPct:
      annualTotalEnergyMwh > 0 ? (annualCoolingEnergyMwh / annualTotalEnergyMwh) * 100 : 0,
    dailyWaterLiters,
    monthlyWaterLiters,
    annualWaterLiters,
    annualWaterMegaliters: annualWaterLiters / 1_000_000,
  };
}

/**
 * Simplified Arrhenius-type viscosity adjustment from 25 °C reference.
 * μ(T) = μ_25 * exp((Ea / R) * (1 / T_K - 1 / 298.15))
 */
export function estimateViscosityAtTemp(
  viscosityAt25MPaS: number,
  tempC: number,
  eaOverR = ILLUSTRATIVE_NADES_EA_OVER_R
): number {
  const tK = tempC + 273.15;
  const tRefK = 298.15;
  return viscosityAt25MPaS * Math.exp(eaOverR * (1 / tK - 1 / tRefK));
}

function rawMouromtseffTurbulent(k: number, cpJ: number, muPaS: number, rho: number): number {
  return (
    Math.pow(rho, 0.8) *
    Math.pow(k, 0.6) *
    Math.pow(cpJ, 0.4) /
    Math.pow(muPaS, 0.4)
  );
}

const WATER_REF = FLUID_REFERENCES[0];
const WATER_MO_25 = rawMouromtseffTurbulent(
  WATER_REF.thermalConductivity,
  WATER_REF.specificHeat * 1000,
  WATER_REF.viscosityAt25 / 1000,
  WATER_REF.density
);

export function evaluateFluidHeatTransfer(
  params: NadesParams,
  geometry: ChannelGeometry,
  eaOverR = ILLUSTRATIVE_NADES_EA_OVER_R,
  waterBaselineAt25?: { htcWm2K: number; pumpingPowerW: number }
): HeatTransferResult {
  const k = Math.max(0.01, params.thermalConductivity); // W/(m·K)
  const cpKJ = Math.max(0.2, params.specificHeat); // kJ/(kg·K)
  const cpJ = cpKJ * 1000; // J/(kg·K)
  const rho = Math.max(100, params.density); // kg/m³
  const muMPaS = Math.max(0.1, estimateViscosityAtTemp(params.viscosityAt25, params.operatingTempC, eaOverR));
  const muPaS = muMPaS / 1000; // Pa·s

  const qW = Math.max(0.1, geometry.heatLoadKw) * 1000;
  const dT = Math.max(1, geometry.deltaTK);
  const dM = Math.max(2, geometry.diameterMm) / 1000;
  const lengthM = Math.max(0.5, geometry.lengthM);

  const areaM2 = (Math.PI * dM * dM) / 4;
  const massFlowKgS = qW / (cpJ * dT);
  const volFlowM3S = massFlowKgS / rho;
  const volumetricFlowLpm = volFlowM3S * 60_000;
  const velocityMs = volFlowM3S / areaM2;

  const volumetricHeatCapacityMJ = (rho * cpKJ) / 1000; // MJ/(m³·K)
  const thermalDiffusivityMm2S = (k / (rho * cpJ)) * 1_000_000; // mm²/s

  const prandtl = (cpJ * muPaS) / k;
  const reynolds = (rho * velocityMs * dM) / muPaS;

  let flowRegime: FlowRegime = 'Laminar';
  let nusselt = 4.36;
  let darcyFriction = 64 / Math.max(1, reynolds);
  const correlationCaveats: string[] = [];

  if (reynolds < 2300) {
    flowRegime = 'Laminar';
    nusselt = 4.36; // Fully developed, uniform wall heat flux
    darcyFriction = 64 / Math.max(1, reynolds);
    correlationCaveats.push(
      'Laminar regime (Re < 2,300): uses Nu = 4.36 (fully developed, uniform heat flux). Entrance effects and micro-channel enhancements are excluded.'
    );
  } else if (reynolds >= 4000) {
    flowRegime = 'Turbulent';
    nusselt = 0.023 * Math.pow(reynolds, 0.8) * Math.pow(prandtl, 0.4); // Dittus–Boelter (heating)
    darcyFriction = 0.3164 * Math.pow(reynolds, -0.25); // Blasius smooth-pipe correlation
    if (reynolds < 10000) {
      correlationCaveats.push(
        'Re is between 4,000 and 10,000: below the standard Dittus–Boelter validity threshold (Re ≥ 10,000); treat h as an approximation.'
      );
    }
    if (prandtl > 160 || prandtl < 0.6) {
      correlationCaveats.push(
        `Pr = ${prandtl.toFixed(1)} lies outside the standard Dittus–Boelter range (0.6–160); turbulent heat transfer estimate carries elevated uncertainty.`
      );
    }
    if (reynolds > 100000) {
      correlationCaveats.push(
        'Re > 100,000: slightly above the Blasius smooth-tube friction correlation range (4,000–100,000).'
      );
    }
  } else {
    flowRegime = 'Transitional';
    const frac = (reynolds - 2300) / (4000 - 2300);
    const nuLam = 4.36;
    const nuTurb = 0.023 * Math.pow(4000, 0.8) * Math.pow(prandtl, 0.4);
    nusselt = nuLam + frac * (nuTurb - nuLam);
    const fLam = 64 / 2300;
    const fTurb = 0.3164 * Math.pow(4000, -0.25);
    darcyFriction = fLam + frac * (fTurb - fLam);
    correlationCaveats.push(
      'Transitional regime (2,300 ≤ Re < 4,000): linear interpolation between laminar and turbulent bounds; real pressure drop and heat transfer fluctuate.'
    );
  }

  const htcWm2K = (nusselt * k) / dM;
  const pressureDropPa = darcyFriction * (lengthM / dM) * (0.5 * rho * velocityMs * velocityMs);
  const pressureDropKpa = pressureDropPa / 1000;
  const pumpingPowerW = pressureDropPa * volFlowM3S; // Ideal hydraulic power (100% pump efficiency)

  const moTurb = rawMouromtseffTurbulent(k, cpJ, muPaS, rho);
  const mouromtseffTurbulentNorm = moTurb / WATER_MO_25;

  const htcRatioToWater = waterBaselineAt25 ? htcWm2K / waterBaselineAt25.htcWm2K : 1;
  const pumpingRatioToWater =
    waterBaselineAt25 && waterBaselineAt25.pumpingPowerW > 0
      ? pumpingPowerW / waterBaselineAt25.pumpingPowerW
      : 1;

  if (velocityMs > 3.5) {
    correlationCaveats.push(
      `High tube velocity (${velocityMs.toFixed(2)} m/s) in the single ${geometry.diameterMm} mm reference channel; practical manifolds split flow across parallel cold plates.`
    );
  }

  return {
    effectiveViscosityMPaS: muMPaS,
    volumetricHeatCapacityMJ,
    thermalDiffusivityMm2S,
    massFlowKgS,
    volumetricFlowLpm,
    velocityMs,
    prandtl,
    reynolds,
    flowRegime,
    nusselt,
    htcWm2K,
    darcyFriction,
    pressureDropKpa,
    pumpingPowerW,
    mouromtseffTurbulentNorm,
    htcRatioToWater,
    pumpingRatioToWater,
    correlationCaveats,
  };
}

export function getWaterBaseline(geometry: ChannelGeometry) {
  return evaluateFluidHeatTransfer(
    {
      thermalConductivity: WATER_REF.thermalConductivity,
      specificHeat: WATER_REF.specificHeat,
      viscosityAt25: WATER_REF.viscosityAt25,
      density: WATER_REF.density,
      operatingTempC: 25,
    },
    geometry,
    WATER_REF.eaOverR
  );
}

export function formatNum(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatWaterVolume(liters: number): { value: string; unit: string } {
  if (!Number.isFinite(liters)) return { value: '—', unit: 'L' };
  if (liters >= 1_000_000) {
    return { value: formatNum(liters / 1_000_000, 2), unit: 'ML' };
  }
  if (liters >= 10_000) {
    return { value: formatNum(liters / 1_000, 1), unit: 'm³' };
  }
  return { value: formatNum(liters, 0), unit: 'L' };
}

export function validateCalculatorInputs(raw: {
  servers: string;
  itPowerKw: string;
  hoursPerDay: string;
  wue: string;
}): {
  errors: Partial<Record<'servers' | 'itPowerKw' | 'hoursPerDay' | 'wue', string>>;
  parsed: { servers: number; itPowerKw: number; hoursPerDay: number; wue: number } | null;
} {
  const errors: Partial<Record<'servers' | 'itPowerKw' | 'hoursPerDay' | 'wue', string>> = {};

  const servers = Number(raw.servers);
  if (raw.servers.trim() === '' || !Number.isFinite(servers) || !Number.isInteger(servers)) {
    errors.servers = 'Enter a whole number of servers.';
  } else if (servers < 1 || servers > 500_000) {
    errors.servers = 'Must be between 1 and 500,000 servers.';
  }

  const itPowerKw = Number(raw.itPowerKw);
  if (raw.itPowerKw.trim() === '' || !Number.isFinite(itPowerKw)) {
    errors.itPowerKw = 'Enter a valid power value in kW.';
  } else if (itPowerKw < 0.1 || itPowerKw > 500_000) {
    errors.itPowerKw = 'Must be between 0.1 and 500,000 kW.';
  }

  const hoursPerDay = Number(raw.hoursPerDay);
  if (raw.hoursPerDay.trim() === '' || !Number.isFinite(hoursPerDay)) {
    errors.hoursPerDay = 'Enter operating hours between 0.5 and 24.';
  } else if (hoursPerDay < 0.5 || hoursPerDay > 24) {
    errors.hoursPerDay = 'Must be between 0.5 and 24 hours/day.';
  }

  const wue = Number(raw.wue);
  if (raw.wue.trim() === '' || !Number.isFinite(wue)) {
    errors.wue = 'Enter a valid WUE value in L/kWh.';
  } else if (wue < 0 || wue > 10) {
    errors.wue = 'Must be between 0.00 and 10.00 L/kWh.';
  }

  if (Object.keys(errors).length > 0) {
    return { errors, parsed: null };
  }

  return {
    errors: {},
    parsed: { servers, itPowerKw, hoursPerDay, wue },
  };
}
