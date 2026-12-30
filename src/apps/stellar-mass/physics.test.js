import { describe as suite, expect, it } from 'vitest';
import * as p from './physics.js';

const at = (name) => {
  const preset = p.PRESETS.find((x) => x.name === name);
  return p.describe(preset.mass, preset.stage);
};

suite('presets', () => {
  it.each([
    ['Earth', 'Rocky Planet', 'none'],
    ['Jupiter', 'Giant Planet', 'none'],
    ['Brown Dwarf', 'Brown Dwarf', 'deuterium'],
    ['Red Dwarf', 'Red Dwarf Star', 'hydrogen'],
    ['Sun', 'Sun-like Star', 'hydrogen'],
    ['Sirius', 'Intermediate-mass Star', 'hydrogen'],
    ['Betelgeuse', 'Red Supergiant', 'carbon'],
    ['White Dwarf', 'White Dwarf', 'none'],
    ['Neutron Star', 'Neutron Star', 'none'],
    ['Black Hole', 'Black Hole', 'none'],
  ])('%s is a %s', (name, type, fusion) => {
    expect(at(name).type).toBe(type);
    expect(at(name).fusion).toBe(fusion);
  });

  it('gives Earth its own radius and gravity', () => {
    expect(at('Earth').radius).toBeCloseTo(6371, -1);
    expect(at('Earth').gravity).toBeCloseTo(9.8, 0);
  });

  it('gives remnants real sizes and masses', () => {
    expect(at('White Dwarf').bodyMass).toBeCloseTo(0.61, 2);
    expect(at('White Dwarf').radius).toBeGreaterThan(7000);
    expect(at('White Dwarf').radius).toBeLessThan(10000);
    expect(at('Neutron Star').radius).toBe(12);
    const bh = at('Black Hole');
    expect(bh.radius).toBeCloseTo(p.schwarzschildRadiusKm(bh.bodyMass), 6);
    expect(bh.escapeVelocity).toBeCloseTo(299792, 0);
  });
});

suite('boundaries', () => {
  it('switches fusion on at the textbook masses', () => {
    const state = (m) => p.describe(m).fusion;
    expect(state(0.0129)).toBe('none');
    expect(state(0.013)).toBe('deuterium');
    expect(state(0.0799)).toBe('deuterium');
    expect(state(0.08)).toBe('hydrogen');
    expect(p.describe(7.99, 'giant').fusion).toBe('helium');
    expect(p.describe(8, 'giant').fusion).toBe('carbon');
  });

  it.each([['deuterium', 0.013], ['hydrogen', 0.08], ['helium', 0.45], ['carbon', 8]])(
    'puts the %s line at %f M☉',
    (fuel, mass) => expect(p.ignitionMass(fuel)).toBeCloseTo(mass, 6),
  );

  it('lowers the ignition mass when bodies are squeezed', () => {
    expect(p.ignitionMass('hydrogen', 0.5)).toBeLessThan(0.08);
  });

  it('ends stars as the lessons say', () => {
    expect(p.fate(7.9)).toBe('White Dwarf');
    expect(p.fate(8)).toBe('Neutron Star');
    expect(p.fate(19.9)).toBe('Neutron Star');
    expect(p.fate(20)).toBe('Black Hole');
  });

  it('keeps remnant masses on the right side of the limits', () => {
    for (let m = 0.08; m < 100; m *= 1.02) {
      const r = p.remnantOf(m);
      if (r.type === 'White Dwarf') expect(r.mass).toBeLessThan(p.MASS.CHANDRASEKHAR);
      if (r.type === 'Neutron Star') expect(r.mass).toBeLessThan(p.MASS.TOV);
      if (r.type === 'Black Hole') expect(r.mass).toBeGreaterThan(p.MASS.TOV);
    }
  });
});

suite('continuity', () => {
  it.each([0.43, 2, 55])('luminosity does not jump at %f M☉', (m) => {
    const ratio = p.mainSequenceLuminosity(m * 1.0001) / p.mainSequenceLuminosity(m * 0.9999);
    expect(ratio).toBeCloseTo(1, 2);
  });

  it('luminosity, lifetime, radius and core temperature are monotonic', () => {
    let prev = p.describe(p.MASS.HYDROGEN);
    for (let m = 0.081; m <= 100; m *= 1.01) {
      const d = p.describe(m);
      expect(d.luminosity).toBeGreaterThan(prev.luminosity);
      expect(d.lifetime).toBeLessThanOrEqual(prev.lifetime);
      expect(d.radius).toBeGreaterThan(prev.radius);
      expect(d.coreTemp).toBeGreaterThan(prev.coreTemp);
      expect(d.radius / prev.radius).toBeLessThan(1.03);
      prev = d;
    }
  });

  it('gives a red dwarf a red dwarf temperature', () => {
    expect(p.describe(0.2).surfaceTemp).toBeGreaterThan(2900);
    expect(p.describe(0.2).surfaceTemp).toBeLessThan(3500);
    expect(p.describe(1).surfaceTemp).toBeCloseTo(5772, 0);
  });
});

suite('squeezing', () => {
  it('raises core temperature as radius falls, down to the horizon', () => {
    expect(p.describe(1, 'main', 0.5).coreTemp).toBeCloseTo(3.14e7, -5);
    const tight = p.describe(1, 'main', 1e-9);
    expect(tight.radius).toBeGreaterThanOrEqual(p.schwarzschildRadiusKm(1));
  });

  it('is ignored for remnants and irregular bodies', () => {
    expect(p.describe(2, 'remnant', 0.1).squeeze).toBe(1);
    expect(p.describe(1e-10, 'main', 0.1).squeeze).toBe(1);
  });
});

suite('calculators', () => {
  it('matches reference values', () => {
    expect(p.schwarzschildRadiusKm(1)).toBeCloseTo(2.95, 2);
    expect(p.eddingtonLuminosity(1) / 1e4).toBeCloseTo(3.8, 1);
    expect(p.eddingtonLuminosity(10) * p.CONSTANTS.SOLAR_LUMINOSITY_W / 1e32).toBeCloseTo(1.47, 1);
    expect(p.salpeterRatio(1, 10)).toBeCloseTo(224, 0);
    expect(p.chirpMass(30, 30)).toBeCloseTo(26.1, 1);
  });
});
