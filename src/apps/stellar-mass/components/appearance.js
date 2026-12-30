/** How the 3D view draws an object. Kept apart from three.js so it can be tested. */

const BLACKBODY = [
  [1000, '#8a3a22'],
  [2500, '#ff5a2a'],
  [3700, '#ff8c42'],
  [5000, '#ffc46b'],
  [6000, '#fff0b0'],
  [7500, '#f8f7ff'],
  [10000, '#cad8ff'],
  [30000, '#9bb0ff'],
];

export function starColor(kelvin) {
  const hit = BLACKBODY.find(([t]) => kelvin <= t);
  return (hit ?? BLACKBODY[BLACKBODY.length - 1])[1];
}

const PULSE = {
  none: [0, 0],
  deuterium: [1.5, 0.02],
  hydrogen: [2, 0.04],
  helium: [2.5, 0.06],
  carbon: [3.5, 0.08],
};

const GLOW = { none: 0.15, deuterium: 0.45, hydrogen: 0.9, helium: 1, carbon: 1.2 };

/** Screen size from radius on a log scale: 10 km to 10⁹ km. */
export const screenSize = (radiusKm) =>
  0.5 + 4.2 * Math.min(1, Math.max(0, (Math.log10(radiusKm) - 1) / 8));

export function appearance(model) {
  const blackHole = model.type === 'Black Hole' || model.atHorizon;
  const [pulseSpeed, pulseAmount] = PULSE[model.fusion];
  let color = '#8a8a9c'; // shines only by reflected light
  if (model.surfaceTemp) color = starColor(model.surfaceTemp);
  if (model.type === 'White Dwarf') color = '#dfe8ff';
  if (model.type === 'Neutron Star') color = '#9bb0ff';
  if (blackHole) color = '#8c7ae6';

  return {
    size: screenSize(model.radius),
    irregular: model.irregular,
    color,
    blackHole,
    core: blackHole ? '#000000' : color,
    coreOpacity: blackHole ? 1 : 0.3,
    glow: blackHole ? 0.3 : GLOW[model.fusion],
    pulseSpeed,
    pulseAmount,
  };
}

export function describeView(model) {
  if (model.irregular) return 'An irregular lump: gravity is too weak to make it round.';
  if (model.type === 'Black Hole' || model.atHorizon) return 'A black sphere: nothing, not even light, gets out.';
  if (model.stage === 'remnant') return `A small, hot ${model.type.toLowerCase()}. No fusion; it is slowly cooling.`;
  const fusing = {
    none: 'not fusing, so it only reflects light or glows with leftover heat',
    deuterium: 'burning deuterium, briefly and faintly',
    hydrogen: 'fusing hydrogen',
    helium: 'fusing helium in its core',
    carbon: 'fusing carbon and heavier elements in its core',
  }[model.fusion];
  return `A round ${model.type.toLowerCase()}, ${fusing}.`;
}
