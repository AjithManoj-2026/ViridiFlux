export type PageId =
  | 'home'
  | 'calculator'
  | 'comparison'
  | 'simulator'
  | 'dashboard'
  | 'about';

export type EstimateTier = 'low' | 'mid' | 'high';

export type CoolingSystemId =
  | 'air'
  | 'evaporative'
  | 'direct-to-chip'
  | 'immersion';

export interface FacilityConfig {
  servers: number;
  itPowerKw: number;
  hoursPerDay: number;
  wue: number;
  baselineCoolingId: CoolingSystemId;
  targetCoolingId: CoolingSystemId;
  estimateTier: EstimateTier;
}

export interface FacilityPreset {
  id: string;
  label: string;
  servers: number;
  itPowerKw: number;
  hoursPerDay: number;
  wue: number;
  note: string;
}

export interface RangeValue {
  low: number;
  mid: number;
  high: number;
}

export interface CoolingSystemSpec {
  id: CoolingSystemId;
  name: string;
  shortName: string;
  mechanism: string;
  wue: RangeValue; // L/kWh (onsite)
  pue: RangeValue; // Total facility power / IT power
  coolingOverheadRatio: RangeValue; // Cooling power / IT power (illustrative share of PUE - 1)
  nonCoolingOverheadRatio: number; // UPS, PDU, lighting / IT power (illustrative)
  rackDensityKw: string;
  thermalCapture: string;
  thermalEfficiencyLabel: string;
  waterProfile: string;
  environmentalImpact: string;
  keyConstraints: string;
  supplyTempRangeC: string;
}

export interface WaterCalculationResult {
  dailyItEnergyKwh: number;
  annualItEnergyKwh: number;
  dailyWaterLiters: number;
  monthlyWaterLiters: number;
  annualWaterLiters: number;
  dailyWaterM3: number;
  monthlyWaterM3: number;
  annualWaterM3: number;
  annualWaterMegaliters: number;
  litersPerServerDay: number;
  wattsPerServer: number;
  olympicPoolsEquivalent: number;
  householdDaysEquivalent: number;
}

export interface FacilitySystemMetrics {
  system: CoolingSystemSpec;
  wue: number;
  pue: number;
  annualItEnergyMwh: number;
  annualCoolingEnergyMwh: number;
  annualOtherOverheadMwh: number;
  annualTotalEnergyMwh: number;
  coolingShareOfTotalPct: number;
  dailyWaterLiters: number;
  monthlyWaterLiters: number;
  annualWaterLiters: number;
  annualWaterMegaliters: number;
}

export interface NadesParams {
  thermalConductivity: number; // W/(m·K)
  specificHeat: number; // kJ/(kg·K)
  viscosityAt25: number; // mPa·s at 25 °C reference
  density: number; // kg/m³
  operatingTempC: number; // °C
}

export interface ChannelGeometry {
  heatLoadKw: number; // kW per reference manifold/channel
  deltaTK: number; // K allowable coolant temperature rise
  diameterMm: number; // mm hydraulic diameter
  lengthM: number; // m reference loop length
}

export interface FluidReference {
  id: string;
  name: string;
  shortName: string;
  provenance: string;
  provenanceKind: 'engineering-standard' | 'literature-lab';
  electricalNote: string;
  citationNote: string;
  thermalConductivity: number; // W/(m·K) at ~25 °C
  specificHeat: number; // kJ/(kg·K) at ~25 °C
  viscosityAt25: number; // mPa·s at ~25 °C
  density: number; // kg/m³ at ~25 °C
  eaOverR: number; // K, illustrative Arrhenius temperature sensitivity
}

export type FlowRegime = 'Laminar' | 'Transitional' | 'Turbulent';

export interface HeatTransferResult {
  effectiveViscosityMPaS: number;
  volumetricHeatCapacityMJ: number; // MJ/(m³·K)
  thermalDiffusivityMm2S: number; // mm²/s
  massFlowKgS: number;
  volumetricFlowLpm: number;
  velocityMs: number;
  prandtl: number;
  reynolds: number;
  flowRegime: FlowRegime;
  nusselt: number;
  htcWm2K: number; // Convective heat transfer coefficient h
  darcyFriction: number;
  pressureDropKpa: number;
  pumpingPowerW: number;
  mouromtseffTurbulentNorm: number; // Normalized to water at 25 °C = 1.00
  htcRatioToWater: number;
  pumpingRatioToWater: number;
  correlationCaveats: string[];
}

export interface ReferenceItem {
  id: string;
  authors: string;
  year: string;
  title: string;
  publication: string;
  topic: 'NADES Chemistry' | 'Cooling & Metrics' | 'Energy & Water' | 'Heat Transfer';
  relevance: string;
}
