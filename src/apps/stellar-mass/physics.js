/**
 * The physics behind the explorer. Pure functions, no React.
 *
 * Masses are in solar masses (M☉), radii in km, temperatures in K and
 * luminosities in solar luminosities (L☉) unless a name says otherwise.
 *
 * These are teaching approximations. What is simplified is listed in
 * SIMPLIFICATIONS at the bottom, and the app shows that list.
 */

export const CONSTANTS = {
  SOLAR_MASS_KG: 1.989e30,
  SOLAR_RADIUS_KM: 696000,
  EARTH_MASS_SOLAR: 3.003e-6,
  EARTH_RADIUS_KM: 6371,
  SOLAR_LUMINOSITY_W: 3.828e26,
  SOLAR_TEFF: 5772,
  G: 6.674e-11,
  C: 299792458,
};

/** Mass thresholds. This is the only place they are written down. */
export const MASS = {
  MIN: 1e-10,
  MAX: 100,
  HYDROSTATIC: 2.5e-10, // about half of Ceres
  ROCKY_MAX: 10 * CONSTANTS.EARTH_MASS_SOLAR,
  DEUTERIUM: 0.013, // about 13 Jupiter masses
  HYDROGEN: 0.08,
  HELIUM: 0.45,
  INTERMEDIATE: 2,
  MASSIVE: 8, // core collapse; carbon and heavier fusion
  BLACK_HOLE: 20,
  STRIPPED: 40, // too massive to become a red supergiant
  CHANDRASEKHAR: 1.4,
  TOV: 2.16,
};

/** Ignition temperatures. */
export const IGNITION = {
  deuterium: 1e6,
  hydrogen: 4e6,
  helium: 1e8,
  carbon: 6e8,
};

export const PRESETS = [
  { name: 'Earth', mass: 3.003e-6, stage: 'main' },
  { name: 'Jupiter', mass: 9.546e-4, stage: 'main' },
  { name: 'Brown Dwarf', mass: 0.05, stage: 'main' },
  { name: 'Red Dwarf', mass: 0.2, stage: 'main' },
  { name: 'Sun', mass: 1, stage: 'main' },
  { name: 'Sirius', mass: 2.1, stage: 'main' },
  { name: 'Betelgeuse', mass: 18, stage: 'giant' },
  // Remnants are chosen by the mass of the star that made them.
  { name: 'White Dwarf', mass: 2, stage: 'remnant' },
  { name: 'Neutron Star', mass: 10, stage: 'remnant' },
  { name: 'Black Hole', mass: 30, stage: 'remnant' },
];

/* ---------- interpolation ---------- */

/** Straight lines on log-log axes between [x, y] anchors. */
function logInterpolate(anchors, x) {
  let i = 0;
  while (i < anchors.length - 2 && x >= anchors[i + 1][0]) i += 1;
  const [x0, y0] = anchors[i];
  const [x1, y1] = anchors[i + 1];
  return y0 * (y1 / y0) ** (Math.log(x / x0) / Math.log(x1 / x0));
}

/* ---------- radius ---------- */

const CERES_MASS = 4.72e-10;
const CERES_RADIUS = 470;

// Real bodies up to Jupiter, then typical brown dwarfs and main-sequence stars.
const RADIUS_ANCHORS = [
  [CERES_MASS, CERES_RADIUS],
  [3.69e-8, 1737], // Moon
  [3.23e-7, 3390], // Mars
  [CONSTANTS.EARTH_MASS_SOLAR, CONSTANTS.EARTH_RADIUS_KM],
  [5.15e-5, 24622], // Neptune
  [2.857e-4, 58232], // Saturn
  [9.546e-4, 69911], // Jupiter
  [MASS.DEUTERIUM, 72000],
  [MASS.HYDROGEN, 0.1 * CONSTANTS.SOLAR_RADIUS_KM],
  [0.2, 0.22 * CONSTANTS.SOLAR_RADIUS_KM],
  [MASS.HELIUM, 0.43 * CONSTANTS.SOLAR_RADIUS_KM],
  [1, CONSTANTS.SOLAR_RADIUS_KM],
];

/** Radius of a body that has not left the main sequence (or never joins it). */
export function baseRadiusKm(mass) {
  if (mass < CERES_MASS) return CERES_RADIUS * Math.cbrt(mass / CERES_MASS);
  if (mass >= 1) return CONSTANTS.SOLAR_RADIUS_KM * mass ** 0.57;
  return logInterpolate(RADIUS_ANCHORS, mass);
}

export function schwarzschildRadiusKm(mass) {
  return (2 * CONSTANTS.G * mass * CONSTANTS.SOLAR_MASS_KG) / CONSTANTS.C ** 2 / 1000;
}

/** Nauenberg (1972) white dwarf mass-radius relation. */
export function whiteDwarfRadiusKm(mass) {
  const x = mass / 1.454;
  return 0.0112 * CONSTANTS.SOLAR_RADIUS_KM * Math.sqrt(x ** (-2 / 3) - x ** (2 / 3));
}

export const NEUTRON_STAR_RADIUS_KM = 12;

/* ---------- life stages ---------- */

export function stagesFor(mass) {
  if (mass < MASS.HYDROGEN) return ['main'];
  if (mass < MASS.HELIUM) return ['main', 'remnant'];
  return ['main', 'giant', 'remnant'];
}

export function stageLabel(stage, mass) {
  if (stage === 'giant') return mass < MASS.MASSIVE ? 'Giant' : 'Supergiant';
  if (stage === 'remnant') return 'Remnant';
  return mass < MASS.HYDROGEN ? 'Today' : 'Main sequence';
}

/** What a star of this initial mass leaves behind, or null if it never was one. */
export function remnantOf(mass) {
  if (mass < MASS.HYDROGEN) return null;
  if (mass < MASS.MASSIVE) {
    // Initial-final mass relation of Kalirai et al. (2008). The lightest
    // stars lose almost nothing.
    const m = Math.min(mass, 0.109 * mass + 0.394);
    return { type: 'White Dwarf', mass: m, radiusKm: whiteDwarfRadiusKm(m) };
  }
  if (mass < MASS.BLACK_HOLE) {
    const m = 1.2 + (0.8 * (mass - MASS.MASSIVE)) / (MASS.BLACK_HOLE - MASS.MASSIVE);
    return { type: 'Neutron Star', mass: m, radiusKm: NEUTRON_STAR_RADIUS_KM };
  }
  const m = 5 + 0.2 * (mass - MASS.BLACK_HOLE);
  return { type: 'Black Hole', mass: m, radiusKm: schwarzschildRadiusKm(m) };
}

export function fate(mass) {
  if (mass < MASS.DEUTERIUM) return 'Never fuses anything';
  if (mass < MASS.HYDROGEN) return 'Cools and fades for ever';
  if (mass < MASS.HELIUM) return 'White dwarf, far in the future';
  return remnantOf(mass).type;
}

export function objectType(mass, stage = 'main') {
  if (stage === 'remnant' && remnantOf(mass)) return remnantOf(mass).type;
  if (stage === 'giant' && mass >= MASS.HELIUM) {
    if (mass < MASS.MASSIVE) return 'Red Giant';
    return mass < MASS.STRIPPED ? 'Red Supergiant' : 'Blue Supergiant';
  }
  if (mass < MASS.HYDROSTATIC) return 'Irregular Object';
  if (mass < MASS.ROCKY_MAX) return 'Rocky Planet';
  if (mass < MASS.DEUTERIUM) return 'Giant Planet';
  if (mass < MASS.HYDROGEN) return 'Brown Dwarf';
  if (mass < MASS.HELIUM) return 'Red Dwarf Star';
  if (mass < MASS.INTERMEDIATE) return 'Sun-like Star';
  if (mass < MASS.MASSIVE) return 'Intermediate-mass Star';
  return 'Massive Star';
}

/* ---------- core temperature and fusion ---------- */

// Central temperature at realistic size, anchored so that the ignition
// temperatures fall on the textbook mass limits.
const CORE_ANCHORS = [
  [MASS.MIN, 300],
  [CERES_MASS, 500],
  [CONSTANTS.EARTH_MASS_SOLAR, 5500],
  [9.546e-4, 2e4],
  [MASS.DEUTERIUM, IGNITION.deuterium],
  [MASS.HYDROGEN, IGNITION.hydrogen],
  [0.2, 6e6],
  [1, 1.57e7],
  [2, 2.1e7],
  [8, 3.4e7],
  [20, 3.7e7],
  [MASS.MAX, 4.5e7],
];

export const mainCoreTemp = (mass) => logInterpolate(CORE_ANCHORS, mass);

/** Core temperature late in life: helium burning, or carbon and beyond. */
export function lateCoreTemp(mass) {
  if (mass < MASS.HELIUM) return (IGNITION.helium * mass) / MASS.HELIUM;
  if (mass < MASS.MASSIVE) {
    return logInterpolate([[MASS.HELIUM, IGNITION.helium], [2, 1.5e8], [8, 2.5e8]], mass);
  }
  return logInterpolate([[8, IGNITION.carbon], [20, 8e8], [MASS.MAX, 1e9]], mass);
}

export function fusionState(coreTemp) {
  if (coreTemp === null || coreTemp < IGNITION.deuterium) return 'none';
  if (coreTemp < IGNITION.hydrogen) return 'deuterium';
  if (coreTemp < IGNITION.helium) return 'hydrogen';
  if (coreTemp < IGNITION.carbon) return 'helium';
  return 'carbon';
}

/**
 * The lowest mass that would reach a fusion stage's temperature if every body
 * were squeezed to `squeeze` times its realistic radius. At squeeze = 1 this
 * gives back the textbook limits.
 */
export function ignitionMass(fuel, squeeze = 1) {
  const curve = fuel === 'helium' || fuel === 'carbon' ? lateCoreTemp : mainCoreTemp;
  const target = IGNITION[fuel] * squeeze;
  let lo = Math.log10(MASS.MIN);
  let hi = Math.log10(MASS.MAX);
  if (curve(10 ** lo) >= target) return MASS.MIN;
  if (curve(10 ** hi) < target) return null;
  for (let i = 0; i < 60; i += 1) {
    const mid = (lo + hi) / 2;
    if (curve(10 ** mid) >= target) hi = mid;
    else lo = mid;
  }
  return 10 ** hi;
}

/* ---------- light ---------- */

const L2 = 0.43; // boundaries of the textbook mass-luminosity relation
const L3 = 2;
const L4 = 55;
// Coefficients chosen so the pieces meet exactly. They round to the usual
// 0.23, 1.4 and 32000.
const K1 = L2 ** 4 / L2 ** 2.3;
const K3 = L3 ** 4 / L3 ** 3.5;
const K4 = (K3 * L4 ** 3.5) / L4;

export function mainSequenceLuminosity(mass) {
  if (mass < MASS.HYDROGEN) return 0;
  if (mass < L2) return K1 * mass ** 2.3;
  if (mass < L3) return mass ** 4;
  if (mass < L4) return K3 * mass ** 3.5;
  return K4 * mass;
}

/** Burrows et al. (2001) cooling laws, at solar metallicity. */
export function brownDwarf(mass, ageGyr = 1) {
  return {
    luminosity: 4e-5 * ageGyr ** -1.3 * (mass / 0.05) ** 2.64,
    teff: 1550 * ageGyr ** -0.32 * (mass / 0.05) ** 0.83,
  };
}

const teffFrom = (luminosity, radiusKm) =>
  CONSTANTS.SOLAR_TEFF * (luminosity / (radiusKm / CONSTANTS.SOLAR_RADIUS_KM) ** 2) ** 0.25;

const radiusFrom = (luminosity, teff) =>
  CONSTANTS.SOLAR_RADIUS_KM * Math.sqrt(luminosity) * (CONSTANTS.SOLAR_TEFF / teff) ** 2;

export function giantStar(mass) {
  const ms = mainSequenceLuminosity(mass);
  let luminosity;
  let teff;
  if (mass < MASS.MASSIVE) {
    luminosity = Math.max(50, 2.5 * ms);
    teff = 4500;
  } else if (mass < MASS.STRIPPED) {
    luminosity = 3 * ms;
    teff = 3600;
  } else {
    luminosity = 1.5 * ms;
    teff = 20000;
  }
  return { luminosity, teff, radiusKm: radiusFrom(luminosity, teff) };
}

/** Main-sequence lifetime in years. Null for bodies that never fuse hydrogen. */
export function lifetimeYears(mass) {
  if (mass < MASS.HYDROGEN) return null;
  // Fuel over burn rate, with the ~3 million year floor that very massive
  // stars do not go below.
  return Math.max((mass / mainSequenceLuminosity(mass)) * 1e10, 3e6);
}

/* ---------- gravity ---------- */

export function surfaceGravity(mass, radiusKm) {
  return (CONSTANTS.G * mass * CONSTANTS.SOLAR_MASS_KG) / (radiusKm * 1000) ** 2;
}

export function escapeVelocityKms(mass, radiusKm) {
  return Math.sqrt((2 * CONSTANTS.G * mass * CONSTANTS.SOLAR_MASS_KG) / (radiusKm * 1000)) / 1000;
}

/* ---------- the whole object ---------- */

export const MAX_SQUEEZE = 3;

/**
 * Everything the screen shows.
 *
 * @param {number} mass     initial mass, M☉
 * @param {string} stage    'main' | 'giant' | 'remnant'
 * @param {number} squeeze  radius as a multiple of the realistic radius
 */
export function describe(mass, stage = 'main', squeeze = 1) {
  const stages = stagesFor(mass);
  const at = stages.includes(stage) ? stage : 'main';
  const remnant = at === 'remnant' ? remnantOf(mass) : null;
  const giant = at === 'giant' ? giantStar(mass) : null;
  const irregular = at === 'main' && mass < MASS.HYDROSTATIC;
  const bodyMass = remnant ? remnant.mass : mass;

  const realisticRadius = remnant?.radiusKm ?? giant?.radiusKm ?? baseRadiusKm(mass);
  const canSqueeze = !remnant && !irregular;
  // Nothing can be squeezed inside its own Schwarzschild radius and stay itself.
  const minSqueeze = Math.max(1e-3, schwarzschildRadiusKm(bodyMass) / realisticRadius);
  const s = canSqueeze ? Math.min(MAX_SQUEEZE, Math.max(minSqueeze, squeeze)) : 1;
  const radius = realisticRadius * s;

  let coreTemp = null;
  if (!remnant) coreTemp = (giant ? lateCoreTemp(mass) : mainCoreTemp(mass)) / s;
  const fusion = fusionState(coreTemp);

  let luminosity = null;
  let surfaceTemp = null;
  const isStar = mass >= MASS.HYDROGEN;
  const burning = ['hydrogen', 'helium', 'carbon'].includes(fusion);
  if (giant) {
    luminosity = giant.luminosity;
    surfaceTemp = giant.teff / Math.sqrt(s);
  } else if (!remnant && isStar && burning) {
    luminosity = mainSequenceLuminosity(mass);
    surfaceTemp = teffFrom(luminosity, radius);
  } else if (!remnant && !isStar && mass >= MASS.DEUTERIUM) {
    const bd = brownDwarf(mass);
    luminosity = bd.luminosity;
    surfaceTemp = bd.teff / Math.sqrt(s);
  }

  return {
    mass,
    stage: at,
    stages,
    type: objectType(mass, at),
    fate: fate(mass),
    bodyMass,
    irregular,
    canSqueeze,
    squeeze: s,
    minSqueeze,
    radius,
    realisticRadius,
    atHorizon: radius <= schwarzschildRadiusKm(bodyMass) * 1.001,
    coreTemp,
    fusion,
    luminosity,
    surfaceTemp,
    gravity: irregular ? null : surfaceGravity(bodyMass, radius),
    escapeVelocity: irregular ? null : escapeVelocityKms(bodyMass, radius),
    lifetime: lifetimeYears(mass),
  };
}

/* ---------- used by the lesson calculators ---------- */

/** Eddington luminosity in L☉ for opacity 0.34 cm²/g (ionised hydrogen). */
export function eddingtonLuminosity(mass) {
  const kappa = 0.034; // m²/kg
  const watts =
    (4 * Math.PI * CONSTANTS.G * mass * CONSTANTS.SOLAR_MASS_KG * CONSTANTS.C) / kappa;
  return watts / CONSTANTS.SOLAR_LUMINOSITY_W;
}

/** How much slower a clock runs at r = x Schwarzschild radii (x > 1). */
export const timeDilation = (x) => 1 / Math.sqrt(1 - 1 / x);

/** Stars per unit mass interval at m1 relative to m2 (Salpeter). */
export const salpeterRatio = (m1, m2) => (m1 / m2) ** -2.35;

/** Difference in gravitational acceleration across a height h at the horizon. */
export function horizonTide(mass, heightM = 2) {
  const r = schwarzschildRadiusKm(mass) * 1000;
  return (2 * CONSTANTS.G * mass * CONSTANTS.SOLAR_MASS_KG * heightM) / r ** 3;
}

/** Fraction of rest energy released falling from far away to radius r (Newtonian). */
export const accretionEfficiency = (mass, radiusKm) =>
  schwarzschildRadiusKm(mass) / (2 * radiusKm);

export const chirpMass = (m1, m2) => (m1 * m2) ** 0.6 / (m1 + m2) ** 0.2;

export const SIMPLIFICATIONS = [
  'The slider sets the mass a body starts with. Stars lose mass as they age, so a remnant is lighter than the star that made it.',
  'Core temperature is a smooth curve through typical values, set so that fusion starts at the usual textbook masses. Real values depend on age and composition.',
  'Squeezing is a thought experiment: core temperature is scaled as 1/radius and brightness is held fixed. It ignores degeneracy pressure, which in real brown dwarfs and white dwarfs stops that rise.',
  'The 8 and 20 M☉ boundaries between white dwarf, neutron star and black hole are blurry. Composition, spin and a companion star can change the outcome.',
  'Planet radii follow Solar System examples. A real planet of the same mass can be larger or smaller, depending on what it is made of.',
  'Luminosity uses the piecewise mass-luminosity relation. Giant, supergiant and remnant masses are rough representative values. Brown dwarfs are shown at an age of 1 billion years.',
  'The giant and supergiant views show the hottest core a star reaches. It spends most of that late stage fusing helium.',
  'Lifetimes are a rough fuel-over-brightness estimate and can be out by a factor of two or so.',
  'The Chandrasekhar limit (1.4 M☉) and the TOV limit (about 2.2 M☉, still uncertain) apply to the mass of the remnant, not of the original star.',
];
