/** Small calculators for the advanced lessons. */
import { useState } from 'react';
import * as p from '../physics.js';
import { formatNumber, formatRadius } from '../format.js';

function Range({ label, min, max, value, onChange, shown }) {
  return (
    <label className="tool-input">
      <span>{label}: <strong>{shown}</strong></span>
      <input type="range" min={min} max={max} step="0.01" value={value} aria-valuetext={shown} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

/** A slider over powers of ten. */
function useLog(initial) {
  const [log, setLog] = useState(Math.log10(initial));
  return [10 ** log, log, setLog];
}

function MassRange({ label = 'Mass', min, max, state }) {
  const [mass, log, setLog] = state;
  return <Range label={label} min={Math.log10(min)} max={Math.log10(max)} value={log} onChange={setLog} shown={`${formatNumber(mass)} M☉`} />;
}

function Results({ rows }) {
  return (
      <dl className="tool-results" aria-live="polite">
        {rows.map(([name, value]) => (
          <div key={name}><dt>{name}</dt><dd>{value}</dd></div>
        ))}
      </dl>
  );
}

function Schwarzschild() {
  const mass = useLog(10);
  const rs = p.schwarzschildRadiusKm(mass[0]);
  return (
    <>
      <MassRange min={1} max={1e7} state={mass} />
      <Results rows={[
        ['Schwarzschild radius', formatRadius(rs)],
        ['Escape speed there', `${formatNumber(p.escapeVelocityKms(mass[0], rs))} km/s (light speed)`],
        ['Stretch across a 2 m person', `${formatNumber(p.horizonTide(mass[0]))} m/s²`],
      ]} />
    </>
  );
}

function Eddington() {
  const mass = useLog(10);
  const limit = p.eddingtonLuminosity(mass[0]);
  return (
    <>
      <MassRange min={1} max={100} state={mass} />
      <Results rows={[
        ['Eddington limit', `${formatNumber(limit)} L☉`],
        ['Main-sequence star of this mass', `${formatNumber(p.mainSequenceLuminosity(mass[0]))} L☉`],
        ['Fraction of the limit', `${formatNumber((100 * p.mainSequenceLuminosity(mass[0])) / limit)}%`],
      ]} />
    </>
  );
}

function TimeDilation() {
  const [log, setLog] = useState(0); // log10(x - 1)
  const x = 1 + 10 ** log;
  return (
    <>
      <Range label="Distance from the centre" min={-3} max={2} value={log} onChange={setLog} shown={`${x.toFixed(3)} Schwarzschild radii`} />
      <Results rows={[['One hour here lasts, far away', `${formatNumber(p.timeDilation(x))} hours`]]} />
    </>
  );
}

function Imf() {
  const small = useLog(1);
  const big = useLog(10);
  return (
    <>
      <MassRange label="First mass" min={0.5} max={100} state={small} />
      <MassRange label="Second mass" min={0.5} max={100} state={big} />
      <Results rows={[['Stars born near the first, for each near the second', formatNumber(p.salpeterRatio(small[0], big[0]))]]} />
    </>
  );
}

function Accretion() {
  const radius = useLog(1e4);
  const [r, log, setLog] = radius;
  const mass = useLog(1);
  const inside = r <= p.schwarzschildRadiusKm(mass[0]) * 3;
  return (
    <>
      <MassRange min={0.5} max={2} state={mass} />
      <Range label="Radius of the object" min={1} max={5} value={log} onChange={setLog} shown={`${formatNumber(r)} km`} />
      <Results rows={[
        ['Energy released by falling to its surface', inside ? 'Too compact for this Newtonian formula' : `${formatNumber(100 * p.accretionEfficiency(mass[0], r))}% of mc²`],
        ['Hydrogen fusion, for comparison', '0.7% of mc²'],
      ]} />
    </>
  );
}

function Chirp() {
  const a = useLog(30);
  const b = useLog(30);
  return (
    <>
      <MassRange label="First mass" min={1} max={100} state={a} />
      <MassRange label="Second mass" min={1} max={100} state={b} />
      <Results rows={[['Chirp mass', `${formatNumber(p.chirpMass(a[0], b[0]))} M☉`]]} />
    </>
  );
}

const TOOLS = { schwarzschild: Schwarzschild, eddington: Eddington, timeDilation: TimeDilation, imf: Imf, accretion: Accretion, chirp: Chirp };

export default function LessonTool({ name }) {
  const Tool = TOOLS[name];
  return (
    <div className="lesson-tool">
      <div className="lesson-tool-title">Try the numbers</div>
      <Tool />
    </div>
  );
}
