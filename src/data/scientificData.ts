import {
  ChannelGeometry,
  CoolingSystemSpec,
  FacilityConfig,
  FacilityPreset,
  FluidReference,
  NadesParams,
  ReferenceItem,
} from '../types/viridiflux';

import heroCoolingLab from '../assets/images/hero_cooling_lab_1798182357343.jpg';
import nadesGlassSamples from '../assets/images/nades_glass_samples_1798182358499.jpg';
import coolingManifoldDetail from '../assets/images/cooling_manifold_detail_1798182357411.jpg';

export const ASSETS = {
  heroCoolingLab,
  nadesGlassSamples,
  coolingManifoldDetail,
} as const;
export const DEFAULT_FACILITY: FacilityConfig = {
  servers: 1200,
  itPowerKw: 1000,
  hoursPerDay: 24,
  wue: 1.8,
  baselineCoolingId: 'evaporative',
  targetCoolingId: 'direct-to-chip',
  estimateTier: 'mid',
};

export const FACILITY_PRESETS: FacilityPreset[] = [
  {
    id: 'small',
    label: 'Small Server Room',
    servers: 120,
    itPowerKw: 60,
    hoursPerDay: 24,
    wue: 0.4,
    note: 'Illustrative air-cooled room (~500 W/server)',
  },
  {
    id: 'enterprise',
    label: 'Mid-Size Enterprise',
    servers: 1200,
    itPowerKw: 1000,
    hoursPerDay: 24,
    wue: 1.8,
    note: 'Illustrative evaporative-cooled hall (~833 W/server)',
  },
  {
    id: 'colocation',
    label: 'Regional Colocation',
    servers: 6000,
    itPowerKw: 5000,
    hoursPerDay: 24,
    wue: 1.5,
    note: 'Illustrative hybrid-cooled facility (~833 W/server)',
  },
  {
    id: 'campus',
    label: 'Large Campus Hall',
    servers: 18000,
    itPowerKw: 15000,
    hoursPerDay: 24,
    wue: 1.2,
    note: 'Illustrative high-efficiency campus (~833 W/server)',
  },
];

/**
 * Representative literature-range figures for data-centre cooling architectures.
 * Actual facility performance varies substantially with local climate, wet-bulb
 * temperature, IT load factor, water-treatment cycles, and heat-rejection plant.
 */
export const COOLING_SYSTEMS: CoolingSystemSpec[] = [
  {
    id: 'air',
    name: 'Traditional Air Cooling',
    shortName: 'Traditional Air',
    mechanism: 'CRAC/CRAH units paired with air-cooled mechanical chillers and room-level airflow.',
    wue: { low: 0.0, mid: 0.4, high: 0.8 },
    pue: { low: 1.5, mid: 1.65, high: 2.0 },
    coolingOverheadRatio: { low: 0.36, mid: 0.5, high: 0.82 },
    nonCoolingOverheadRatio: 0.15,
    rackDensityKw: '5–15 kW/rack',
    thermalCapture: 'Room-level air convection',
    thermalEfficiencyLabel: 'Lower',
    waterProfile: 'Low direct onsite use (mainly humidification or trim); higher upstream grid water if powered by thermoelectric plants.',
    environmentalImpact: 'Minimises direct local water draw compared with cooling towers, but elevated compressor and fan electricity increases indirect carbon and grid-level water intensity.',
    keyConstraints: 'Struggles with dense AI/HPC racks (>15–20 kW) due to low volumetric heat capacity of air and hotspot recirculation.',
    supplyTempRangeC: '18–27 °C (ASHRAE A1)',
  },
  {
    id: 'evaporative',
    name: 'Evaporative Cooling',
    shortName: 'Evaporative',
    mechanism: 'Cooling towers or direct/indirect adiabatic evaporative heat rejection using latent heat of water.',
    wue: { low: 1.2, mid: 1.8, high: 2.8 },
    pue: { low: 1.2, mid: 1.35, high: 1.5 },
    coolingOverheadRatio: { low: 0.1, mid: 0.22, high: 0.36 },
    nonCoolingOverheadRatio: 0.13,
    rackDensityKw: '10–25 kW/rack',
    thermalCapture: 'Evaporative heat rejection + air distribution',
    thermalEfficiencyLabel: 'Moderate',
    waterProfile: 'Substantial continuous onsite evaporation plus mineral blowdown; sensitive to ambient humidity and cycles of concentration.',
    environmentalImpact: 'Reduces cooling electricity relative to compressor-heavy air cooling, but places continuous demand on municipal or groundwater supplies in water-stressed watersheds.',
    keyConstraints: 'Requires water treatment chemicals against scaling and biological growth; effectiveness drops in high-humidity climates.',
    supplyTempRangeC: '18–27 °C (wet-bulb dependent)',
  },
  {
    id: 'direct-to-chip',
    name: 'Direct-to-Chip Liquid Cooling',
    shortName: 'Direct-to-Chip',
    mechanism: 'Closed-loop cold plates mounted on CPUs/GPUs linked to CDUs and dry or hybrid heat exchangers.',
    wue: { low: 0.0, mid: 0.35, high: 0.7 },
    pue: { low: 1.1, mid: 1.18, high: 1.3 },
    coolingOverheadRatio: { low: 0.04, mid: 0.1, high: 0.2 },
    nonCoolingOverheadRatio: 0.08,
    rackDensityKw: '30–100+ kW/rack',
    thermalCapture: 'Approx. 60–75% liquid at processor; remainder air',
    thermalEfficiencyLabel: 'High',
    waterProfile: 'Near-zero onsite water with closed-loop dry coolers; moderate seasonal draw if adiabatic trim is used during peak summer days.',
    environmentalImpact: 'Simultaneously lowers onsite water consumption and cooling electricity; higher return temperatures improve feasibility of low-grade waste-heat reuse.',
    keyConstraints: 'Residual air cooling still needed for memory, drives, and PSUs; requires glycol/inhibitor maintenance and leak-detection manifolds.',
    supplyTempRangeC: '25–45 °C (ASHRAE W3–W4)',
  },
  {
    id: 'immersion',
    name: 'Immersion Cooling',
    shortName: 'Immersion',
    mechanism: 'Single-phase dielectric fluid bath submerging entire servers, rejecting heat via closed-loop dry coolers.',
    wue: { low: 0.0, mid: 0.08, high: 0.2 },
    pue: { low: 1.04, mid: 1.1, high: 1.18 },
    coolingOverheadRatio: { low: 0.01, mid: 0.05, high: 0.12 },
    nonCoolingOverheadRatio: 0.05,
    rackDensityKw: '50–150+ kW/rack',
    thermalCapture: 'Approx. 95–100% direct fluid immersion',
    thermalEfficiencyLabel: 'High',
    waterProfile: 'Minimal onsite water when paired with dry coolers; closed dielectric bath eliminates continuous evaporation.',
    environmentalImpact: 'Very low operational cooling energy and water use; eliminates server fans. Lifecycle impact depends strongly on dielectric fluid sourcing, stability, and end-of-life handling.',
    keyConstraints: 'Requires specialised tanks, chassis modification, and floor-loading support; fluid viscosity and cost remain key engineering considerations.',
    supplyTempRangeC: '30–50 °C (single-phase)',
  },
];

export const DEFAULT_NADES_PARAMS: NadesParams = {
  thermalConductivity: 0.3,
  specificHeat: 2.6,
  viscosityAt25: 18,
  density: 1160,
  operatingTempC: 35,
};

export const DEFAULT_CHANNEL_GEOMETRY: ChannelGeometry = {
  heatLoadKw: 10,
  deltaTK: 10,
  diameterMm: 12,
  lengthM: 10,
};

/**
 * Published approximate thermophysical properties near 25 °C (298.15 K).
 * Ea/R values are simplified illustrative Arrhenius sensitivities for educational
 * exploration and do not replace measured temperature-dependent fluid curves.
 */
export const FLUID_REFERENCES: FluidReference[] = [
  {
    id: 'water',
    name: 'Deionised Water (25 °C)',
    shortName: 'Water',
    provenance: 'Validated Reference · NIST / IAPWS',
    provenanceKind: 'engineering-standard',
    electricalNote: 'Conductive (indirect cold-plate loops only)',
    citationNote: 'Standard pure-water thermophysical properties at 25 °C, 1 atm.',
    thermalConductivity: 0.607,
    specificHeat: 4.181,
    viscosityAt25: 0.89,
    density: 997,
    eaOverR: 1850,
  },
  {
    id: 'pg30',
    name: 'Water–Glycol 30 wt% (25 °C)',
    shortName: 'Glycol 30%',
    provenance: 'Validated Reference · ASHRAE Handbook',
    provenanceKind: 'engineering-standard',
    electricalNote: 'Conductive (inhibited indirect loops)',
    citationNote: 'Representative 30% ethylene-glycol aqueous secondary coolant at 25 °C.',
    thermalConductivity: 0.452,
    specificHeat: 3.71,
    viscosityAt25: 2.05,
    density: 1039,
    eaOverR: 2250,
  },
  {
    id: 'dielectric-pao',
    name: 'Synthetic Dielectric Oil, PAO-type (25 °C)',
    shortName: 'Dielectric Oil',
    provenance: 'Validated Reference · Representative Literature',
    provenanceKind: 'engineering-standard',
    electricalNote: 'Electrically insulating (single-phase immersion)',
    citationNote: 'Approximate properties of low-viscosity synthetic hydrocarbon immersion fluid at ~25 °C.',
    thermalConductivity: 0.145,
    specificHeat: 2.15,
    viscosityAt25: 16.0,
    density: 820,
    eaOverR: 2600,
  },
  {
    id: 'glyceline',
    name: 'ChCl : Glycerol 1:2 (Neat, ~25 °C)',
    shortName: 'ChCl:Gly (1:2)',
    provenance: 'Literature Lab Data · Not IT-Cooling Validated',
    provenanceKind: 'literature-lab',
    electricalNote: 'Ionically conductive (not for bare immersion)',
    citationNote: 'Typical published laboratory range for neat Glyceline at ~25 °C (viscosity ~250–300 mPa·s).',
    thermalConductivity: 0.23,
    specificHeat: 2.38,
    viscosityAt25: 280.0,
    density: 1180,
    eaOverR: 4200,
  },
  {
    id: 'hydrated-nades',
    name: 'Hydrated ChCl : Urea (~20 wt% H₂O, ~25 °C)',
    shortName: 'Hydrated DES',
    provenance: 'Literature Lab Data · Not IT-Cooling Validated',
    provenanceKind: 'literature-lab',
    electricalNote: 'Ionically conductive (indirect loops only)',
    citationNote: 'Illustrative lab-measured regime showing sharp viscosity drop upon water addition; depends strongly on water content.',
    thermalConductivity: 0.34,
    specificHeat: 2.85,
    viscosityAt25: 14.0,
    density: 1150,
    eaOverR: 2800,
  },
];

export const ILLUSTRATIVE_NADES_EA_OVER_R = 2600; // K

export const HOME_KEY_METRICS = [
  {
    value: '1.0–2.0',
    unit: '%',
    label: 'Global electricity share',
    context: 'Estimated data-centre demand excluding cryptocurrency (IEA, recent annual assessments).',
  },
  {
    value: '1.2–2.8',
    unit: 'L/kWh',
    label: 'Evaporative onsite WUE',
    context: 'Typical climate-dependent range for cooling-tower and adiabatic facilities.',
  },
  {
    value: '~1.58',
    unit: 'ratio',
    label: 'Surveyed global PUE',
    context: 'Recent Uptime Institute annual survey average across reporting operators.',
  },
  {
    value: '30–40',
    unit: '%',
    label: 'Legacy cooling energy share',
    context: 'Approximate share of total facility electricity consumed by cooling in older air-cooled sites.',
  },
];

export const REFERENCES: ReferenceItem[] = [
  {
    id: 'abbott-2003',
    authors: 'Abbott, A. P., Capper, G., Davies, D. L., Rasheed, R. K., & Tambyrajah, V.',
    year: '2003',
    title: 'Novel solvent properties of choline chloride/urea mixtures.',
    publication: 'Chemical Communications, (1), 70–71.',
    topic: 'NADES Chemistry',
    relevance: 'Foundational report defining deep eutectic solvents via hydrogen-bond-driven melting-point depression.',
  },
  {
    id: 'choi-2011',
    authors: 'Choi, Y. H., van Spronsen, J., Dai, Y., Verberne, M., Hollmann, F., Arends, I. W. C. E., Witkamp, G.-J., & Verpoorte, R.',
    year: '2011',
    title: 'Are natural deep eutectic solvents the missing link in understanding cellular metabolism and physiology?',
    publication: 'Plant Physiology, 156(4), 1701–1705.',
    topic: 'NADES Chemistry',
    relevance: 'Introduced the term Natural Deep Eutectic Solvents (NADES) for bio-based mixtures of primary plant metabolites.',
  },
  {
    id: 'smith-2014',
    authors: 'Smith, E. L., Abbott, A. P., & Ryder, K. S.',
    year: '2014',
    title: 'Deep eutectic solvents (DESs) and their applications.',
    publication: 'Chemical Reviews, 114(21), 11060–11082.',
    topic: 'NADES Chemistry',
    relevance: 'Comprehensive review of DES classes, viscosity, density, ionic conductivity, and thermophysical behaviour.',
  },
  {
    id: 'greengrid-wue',
    authors: 'The Green Grid.',
    year: '2011',
    title: 'Water Usage Effectiveness (WUE): A Green Grid Data Center Sustainability Metric.',
    publication: 'White Paper #35.',
    topic: 'Cooling & Metrics',
    relevance: 'Defines onsite WUE (L/kWh) as annual site water usage divided by IT equipment energy.',
  },
  {
    id: 'greengrid-pue',
    authors: 'The Green Grid.',
    year: '2012',
    title: 'PUE: A Comprehensive Examination of the Metric.',
    publication: 'White Paper #49.',
    topic: 'Cooling & Metrics',
    relevance: 'Standardises Power Usage Effectiveness (PUE) boundaries and measurement categories.',
  },
  {
    id: 'ashrae-tc99',
    authors: 'ASHRAE Technical Committee 9.9.',
    year: '2021',
    title: 'Thermal Guidelines for Data Processing Environments (5th ed.) & Liquid Cooling Guidelines for Datacom Equipment Centers.',
    publication: 'ASHRAE Datacom Series.',
    topic: 'Cooling & Metrics',
    relevance: 'Establishes air (A1–A4) and liquid (W1–W5) supply temperature classes and coolant compatibility practices.',
  },
  {
    id: 'lbnl-report',
    authors: 'Shehabi, A., Smith, S. J., Hubbard, A., Newkirk, A., Lei, N., et al.',
    year: '2024',
    title: 'United States Data Center Energy Usage Report.',
    publication: 'Lawrence Berkeley National Laboratory (LBNL).',
    topic: 'Energy & Water',
    relevance: 'Empirical analysis of data-centre electricity demand, cooling trends, and direct/indirect water consumption.',
  },
  {
    id: 'iea-2024',
    authors: 'International Energy Agency (IEA).',
    year: '2024',
    title: 'Electricity 2024: Analysis and forecast to 2026.',
    publication: 'IEA Publications, Paris.',
    topic: 'Energy & Water',
    relevance: 'Context for global data-centre share of total electricity consumption.',
  },
  {
    id: 'incropera',
    authors: 'Bergman, T. L., Lavine, A. S., Incropera, F. P., & DeWitt, D. P.',
    year: '2017',
    title: 'Fundamentals of Heat and Mass Transfer (8th ed.).',
    publication: 'John Wiley & Sons.',
    topic: 'Heat Transfer',
    relevance: 'Source of internal-flow Nusselt correlations (laminar constant heat flux Nu = 4.36, Dittus–Boelter) and Darcy–Weisbach friction equations.',
  },
];

export const CHART_COLORS = {
  forest: '#1B5E3F',
  forestSoft: 'rgba(27, 94, 63, 0.16)',
  forestMid: 'rgba(27, 94, 63, 0.72)',
  hydro: '#2B5F82',
  hydroSoft: 'rgba(43, 95, 130, 0.16)',
  hydroMid: 'rgba(43, 95, 130, 0.72)',
  charcoal: '#2E3633',
  charcoalSoft: 'rgba(46, 54, 51, 0.65)',
  slate: '#7D8A84',
  slateLight: '#C5CEC9',
  caution: '#9A6516',
  grid: '#E5EAE7',
  tick: '#55605B',
} as const;
