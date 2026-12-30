import { useId, useState } from 'react';
import { MASS, ignitionMass, lateCoreTemp, mainCoreTemp } from '../physics.js';
import { formatMass, formatNumber, powerOfTen } from '../format.js';

const PAD = { top: 34, right: 16, bottom: 50, left: 56 };
const LOG_MIN = -10;
const LOG_MAX = 2;
const Y_MAX = 9.5; // log10 K
const Y_SPLIT = 6; // below 10⁶ K nothing fuses, so that zone is compressed
const LOW_ZONE = 70; // px

const range = (from, to, n) =>
  Array.from({ length: n + 1 }, (_, i) => 10 ** (from + ((to - from) * i) / n));

const MAIN_CURVE = range(LOG_MIN, LOG_MAX, 240);
const HELIUM_CURVE = range(Math.log10(MASS.HELIUM), Math.log10(MASS.MASSIVE * 0.99999), 40);
const CARBON_CURVE = range(Math.log10(MASS.MASSIVE), LOG_MAX, 30);

function thresholds(squeeze) {
  const moved = squeeze === 1 ? '' : ' The line has moved because you have changed the radius.';
  const fusion = (fuel, name, color, text) => ({
    id: fuel,
    name,
    color,
    mass: ignitionMass(fuel, squeeze),
    text: `${text}${moved}`,
  });
  return [
    {
      id: 'hydrostatic',
      name: 'Round shape',
      color: '#4ade80',
      mass: MASS.HYDROSTATIC,
      text: 'Above roughly 2.5 × 10⁻¹⁰ M☉ (about half of Ceres) gravity can pull a body into a sphere. The exact value depends on what it is made of.',
    },
    fusion('deuterium', 'Deuterium fusion', '#fb923c', 'About 1 million K. At realistic size this is 0.013 M☉ (13 Jupiter masses), where brown dwarfs begin.'),
    fusion('hydrogen', 'Hydrogen fusion', '#f4d03f', 'About 4 million K. At realistic size this is 0.08 M☉, the smallest true stars.'),
    fusion('helium', 'Helium fusion', '#f472b6', 'About 100 million K, reached late in life as a red giant by stars above roughly 0.45 M☉.'),
    fusion('carbon', 'Carbon fusion', '#ef4444', 'About 600 million K, reached late in life by stars above roughly 8 M☉. They go on to build elements up to iron.'),
    {
      id: 'chandrasekhar',
      name: 'Chandrasekhar limit',
      color: '#60a5fa',
      mass: MASS.CHANDRASEKHAR,
      remnantOnly: true,
      text: 'The most a white dwarf can weigh, about 1.4 M☉. It is a limit on the remnant, not on the original star.',
    },
    {
      id: 'tov',
      name: 'TOV limit',
      color: '#a78bfa',
      mass: MASS.TOV,
      remnantOnly: true,
      text: 'The most a neutron star can weigh: about 2.2 M☉, still uncertain. A heavier collapsed core becomes a black hole. It is a limit on the remnant, not on the original star.',
    },
  ];
}

export default function MassChart({ width, model }) {
  const [openId, setOpenId] = useState(null);
  const clipId = useId();
  const w = Math.max(200, width - PAD.left - PAD.right);
  const height = width < 500 ? 340 : 450; // leaves the mass slider in reach on phones
  const h = height - PAD.top - PAD.bottom;
  const remnant = model.stage === 'remnant';

  const x = (mass) => ((Math.log10(mass) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * w;
  const y = (temp) => {
    const log = Math.max(0, Math.log10(temp));
    if (log < Y_SPLIT) return h - (log / Y_SPLIT) * LOW_ZONE;
    return h - LOW_ZONE - ((log - Y_SPLIT) / (Y_MAX - Y_SPLIT)) * (h - LOW_ZONE);
  };
  const path = (masses, temp) =>
    masses
      .map((m, i) => `${i ? 'L' : 'M'}${x(m).toFixed(1)},${y(temp(m) / model.squeeze).toFixed(1)}`)
      .join('');

  const all = thresholds(model.squeeze);
  const visible = all.filter((t) => t.mass !== null && (!t.remnantOnly || remnant));
  const numberOf = (t) => all.indexOf(t) + 1;
  const open = all.find((t) => t.id === openId);
  const late = model.stage === 'giant';

  const summary = remnant
    ? `${model.type} of ${formatMass(model.bodyMass)}, not fusing.`
    : `${model.type} of ${formatMass(model.mass)} with a core temperature of ${formatNumber(model.coreTemp)} kelvin.`;

  return (
    <figure className="chart">
      <svg width={width} height={height} role="img" aria-label={`Core temperature against mass. ${summary}`}>
        <g transform={`translate(${PAD.left}, ${PAD.top})`}>
          <line x1={0} x2={w} y1={h - LOW_ZONE} y2={h - LOW_ZONE} className="zone-line" />
          <text x={w - 5} y={h - LOW_ZONE + 16} textAnchor="end" className="chart-note">
            No fusion (compressed scale)
          </text>

          {[0, 2, 4, 6, 7, 8, 9].map((log) => (
            <g key={log}>
              <line x1={0} x2={w} y1={y(10 ** log)} y2={y(10 ** log)} className="grid-line" />
              <text x={-8} y={y(10 ** log) + 4} textAnchor="end" className="tick">
                {powerOfTen(log)}
              </text>
            </g>
          ))}
          {[-10, -8, -6, -4, -2, 0, 2].map((log) => (
            <g key={log}>
              <line x1={x(10 ** log)} x2={x(10 ** log)} y1={0} y2={h} className="grid-line" />
              <text x={x(10 ** log)} y={h + 20} textAnchor="middle" className="tick">
                {powerOfTen(log)}
              </text>
            </g>
          ))}

          {visible.map((t) => {
            // Remnant limits sit inside the plot, clear of the fusion numbers.
            const row = t.remnantOnly
              ? 12 + 20 * (numberOf(t) % 2)
              : (numberOf(t) % 2) * -18 - 8;
            return (
              <g key={t.id} className="threshold" onClick={() => setOpenId(t.id)}>
                <line
                  x1={x(t.mass)}
                  x2={x(t.mass)}
                  y1={row}
                  y2={h}
                  stroke={t.color}
                  strokeWidth={openId === t.id ? 4 : 2}
                  strokeDasharray={t.remnantOnly ? '10,3' : '6,5'}
                />
                <circle cx={x(t.mass)} cy={row} r={8} fill={t.color} />
                <text x={x(t.mass)} y={row + 4} textAnchor="middle" className="threshold-number">
                  {numberOf(t)}
                </text>
              </g>
            );
          })}

          {/* Squeezed curves run off the top rather than flattening against it. */}
          <clipPath id={clipId}>
            <rect x={0} y={0} width={w} height={h} />
          </clipPath>
          <g clipPath={`url(#${clipId})`}>
          <path d={path(MAIN_CURVE, mainCoreTemp)} className={`curve ${late || remnant ? 'faded' : ''}`} />
          <g className={`curve late ${late ? '' : 'faded'}`}>
            <path d={path(HELIUM_CURVE, lateCoreTemp)} />
            <path d={path(CARBON_CURVE, lateCoreTemp)} />
          </g>
          </g>

          <line x1={0} x2={w} y1={h} y2={h} className="axis" />
          <line x1={0} x2={0} y1={0} y2={h} className="axis" />

          {remnant ? (
            <g>
              {/* The star it came from, and the remnant's own mass. */}
              <line x1={x(model.mass)} x2={x(model.bodyMass)} y1={h - 24} y2={h - 24} className="remnant-link" />
              <circle cx={x(model.mass)} cy={h - 24} r={5} className="remnant-origin" />
              <path
                d={`M${x(model.bodyMass)},${h - 36} l12,12 -12,12 -12,-12z`}
                className="marker"
              />
            </g>
          ) : (
            <g>
              <circle cx={x(model.mass)} cy={Math.max(0, y(model.coreTemp))} r={10} className="marker" />
              <circle cx={x(model.mass)} cy={Math.max(0, y(model.coreTemp))} r={17} className="marker-ring" />
            </g>
          )}

          <text x={w / 2} y={h + 42} textAnchor="middle" className="axis-title">Mass (M☉)</text>
          <text transform={`translate(-44, ${h / 2}) rotate(-90)`} textAnchor="middle" className="axis-title">
            Core Temperature (K)
          </text>
        </g>
      </svg>

      <figcaption>
        <p className="chart-key">
          <span className="key-main">Solid curve: main sequence</span>
          <span className="key-late">Dashed curve: late in life (giants)</span>
          {remnant && <span>Diamond: remnant mass; dot: the star it came from</span>}
        </p>
        <div className="legend">
          {all.map((t) => (
            <button
              key={t.id}
              className={`legend-item ${openId === t.id ? 'active' : ''}`}
              aria-expanded={openId === t.id}
              onClick={() => setOpenId(openId === t.id ? null : t.id)}
            >
              <span className="legend-number" style={{ background: t.color }}>{numberOf(t)}</span>
              {t.name}
            </button>
          ))}
        </div>
        <p className="legend-text" role="status">
          {open
            ? `${open.name}: ${open.text}${open.remnantOnly && !remnant ? ' Its line appears in the Remnant view.' : ''}`
            : 'Tap a line’s name to see what it means.'}
        </p>
      </figcaption>
    </figure>
  );
}
