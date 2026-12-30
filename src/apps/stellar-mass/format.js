import { CONSTANTS } from './physics.js';

const SUPERSCRIPT = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };

export const superscript = (n) => [...String(n)].map((c) => SUPERSCRIPT[c]).join('');

export const powerOfTen = (n) => (n === 0 ? '1' : `10${superscript(n)}`);

/** 3 significant figures, switching to × 10ⁿ for very large and small values. */
export function formatNumber(value) {
  if (value === 0) return '0';
  const abs = Math.abs(value);
  if (abs >= 0.01 && abs < 1e5) {
    return Number(value.toPrecision(3)).toLocaleString('en-US', { maximumSignificantDigits: 3 });
  }
  const [mantissa, exponent] = value.toExponential(2).split('e');
  return `${mantissa} × 10${superscript(Number(exponent))}`;
}

export function formatMass(mass) {
  if (mass < 0.01) return `${formatNumber(mass)} M☉`;
  return `${mass.toFixed(mass < 0.1 ? 3 : mass < 10 ? 2 : 1)} M☉`;
}

export function formatRadius(km) {
  if (km < 1000) return `${formatNumber(km)} km`;
  if (km < 200000) {
    return `${formatNumber(km)} km (${formatNumber(km / CONSTANTS.EARTH_RADIUS_KM)} R⊕)`;
  }
  return `${formatNumber(km / CONSTANTS.SOLAR_RADIUS_KM)} R☉`;
}

export function formatYears(years) {
  for (const [size, word] of [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']]) {
    if (years >= size) return `${formatNumber(years / size)} ${word} years`;
  }
  return `${formatNumber(years)} years`;
}
