import { Component, Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import LearnPanel from '../../shared/components/LearnPanel/LearnPanel.jsx';
import ChallengePanel, { EMPTY_QUIZ } from '../../shared/components/ChallengePanel/ChallengePanel.jsx';
import { useLocalStorage } from '../../shared/hooks/useLocalStorage.js';
import MassChart from './components/MassChart.jsx';
import LessonTool from './components/Tools.jsx';
import { describeView } from './components/appearance.js';
import { BADGES, tierFor } from './badges.js';
import { CONSTANTS, MASS, MAX_SQUEEZE, PRESETS, SIMPLIFICATIONS, describe, stageLabel } from './physics.js';
import { formatMass, formatNumber, formatRadius, formatYears } from './format.js';

import elementaryData from './data/lessons/elementary.json';
import middleSchoolData from './data/lessons/middle-school.json';
import highSchoolData from './data/lessons/high-school.json';
import elementaryQuiz from './data/lessons/elementary-quiz.json';
import middleSchoolQuiz from './data/lessons/middle-school-quiz.json';
import highSchoolQuiz from './data/lessons/high-school-quiz.json';
import './StellarMass.css';

const ObjectView = lazy(() => import('./components/ObjectView.jsx'));

const ALL_LESSONS = [
  [elementaryData, 'Beginner'],
  [middleSchoolData, 'Intermediate'],
  [highSchoolData, 'Advanced'],
]
  .flatMap(([data, difficulty]) => data.lessons.map((lesson) => ({ ...lesson, difficulty })))
  .map((lesson, i) => ({ ...lesson, number: i + 1 }));

const ALL_QUESTIONS = [elementaryQuiz, middleSchoolQuiz, highSchoolQuiz].flatMap((q) => q.questions);

const KEYS = {
  lessons: 'stellar-mass:lesson-progress',
  quiz: 'stellar-mass:quiz-state',
  badges: 'stellar-mass:badges',
  explored: 'stellar-mass:explored',
};

const NO_LESSONS = {};
const NO_BADGES = [];
const NOTHING_EXPLORED = { types: [], squeezed: false };

const prefersReducedMotion = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** WebGL can be missing or blocked; the rest of the app still works. */
class ViewBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return <p className="view-fallback">The 3D view could not start in this browser.</p>;
    }
    return this.props.children;
  }
}

function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(800);
  useEffect(() => {
    if (!ref.current || !window.ResizeObserver) return undefined;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

function useProgress() {
  const [lessons, setLessons] = useLocalStorage(KEYS.lessons, NO_LESSONS);
  const [quiz, setQuiz] = useLocalStorage(KEYS.quiz, EMPTY_QUIZ);
  const [earned, setEarned] = useLocalStorage(KEYS.badges, NO_BADGES);
  const [explored, setExplored] = useLocalStorage(KEYS.explored, NOTHING_EXPLORED);
  const [news, setNews] = useState(null);

  useEffect(() => {
    const state = { lessons: ALL_LESSONS, progress: lessons, quiz, explored, questions: ALL_QUESTIONS.length };
    const fresh = BADGES.filter((b) => !earned.includes(b.id) && b.test(state));
    if (fresh.length === 0) return;
    setEarned([...earned, ...fresh.map((b) => b.id)]);
    setNews(fresh);
  }, [lessons, quiz, explored, earned, setEarned]);

  useEffect(() => {
    if (!news) return undefined;
    const timer = setTimeout(() => setNews(null), 4000);
    return () => clearTimeout(timer);
  }, [news]);

  const reset = () => {
    setLessons(NO_LESSONS);
    setQuiz(EMPTY_QUIZ);
    setEarned(NO_BADGES);
    setExplored(NOTHING_EXPLORED);
    setNews(null);
  };

  const badges = BADGES.map((b) => ({ ...b, earned: earned.includes(b.id) }));
  const points = badges.reduce((sum, b) => sum + (b.earned ? b.points : 0), 0);

  return { lessons, setLessons, quiz, setQuiz, setExplored, badges, tier: tierFor(points), news, reset };
}

function Stat({ label, value, color, note }) {
  return (
    <div className="stat">
      <dt>{label}</dt>
      <dd style={{ color }}>{value}</dd>
      {note && <dd className="stat-note">{note}</dd>}
    </div>
  );
}

function Stats({ model }) {
  const remnant = model.stage === 'remnant';
  const dash = '—';

  const coolingTemp = {
    'White Dwarf': 'Over 100,000 K at birth, cooling',
    'Neutron Star': 'About 1,000,000 K, cooling',
    'Black Hole': 'No surface',
  };
  let surface = model.surfaceTemp ? `${formatNumber(model.surfaceTemp)} K` : dash;
  if (remnant) surface = coolingTemp[model.type];
  else if (!model.surfaceTemp && model.mass < MASS.DEUTERIUM) surface = 'Set by its star';

  return (
    <dl className="stats" aria-label="Properties">
      <Stat label={remnant ? 'Remnant mass' : 'Mass'} value={formatMass(model.bodyMass)} color="#f4d03f"
        note={remnant ? `Left by a ${formatMass(model.mass)} star` : null} />
      <Stat label="Object type" value={model.type} color="#a99bf0" />
      <Stat label="Ends as" value={model.fate} color="#a99bf0" />
      <Stat label="Fusion" value={{ none: 'None', deuterium: 'Deuterium', hydrogen: 'Hydrogen', helium: 'Helium', carbon: 'Carbon and beyond' }[model.fusion]} color="#fb923c" />
      <Stat label="Radius" value={model.irregular ? 'Irregular' : formatRadius(model.radius)} color="#4ade80"
        note={model.atHorizon && model.stage !== 'remnant' ? 'At its Schwarzschild radius: a black hole' : null} />
      <Stat label="Core temperature" value={model.coreTemp ? `${formatNumber(model.coreTemp)} K` : dash} color="#ef4444" />
      <Stat label="Surface temperature" value={surface} color="#ef4444" />
      <Stat label="Luminosity" value={model.luminosity ? `${formatNumber(model.luminosity)} L☉` : dash} color="#f4d03f" />
      <Stat label="Surface gravity" value={model.gravity ? `${formatNumber(model.gravity)} m/s²` : dash} color="#60a5fa"
        note={model.gravity ? `${formatNumber(model.gravity / 9.81)} × Earth's` : null} />
      <Stat label="Escape velocity" value={model.escapeVelocity ? `${formatNumber(model.escapeVelocity)} km/s` : dash} color="#60a5fa" />
      <Stat label="Main-sequence lifetime" value={model.lifetime ? formatYears(model.lifetime) : 'Never fuses hydrogen'} color="#e9e9ea" />
    </dl>
  );
}

export default function StellarMassApp() {
  const [logMass, setLogMass] = useState(0);
  const [stage, setStage] = useState('main');
  // Radius as a multiple of the realistic one. It stays 1 until the radius
  // control is used, so what is shown never depends on what was viewed before.
  const [squeeze, setSqueeze] = useState(1);
  const [panel, setPanel] = useState(null);
  const [moving, setMoving] = useState(() => !prefersReducedMotion());
  const [disk, setDisk] = useState(false);
  const [ref, width] = useWidth();
  const progress = useProgress();

  const mass = 10 ** logMass;
  const model = useMemo(() => describe(mass, stage, squeeze), [mass, stage, squeeze]);

  const { setExplored } = progress;
  useEffect(() => {
    const squeezed = model.mass < MASS.HYDROGEN && !['none', 'deuterium'].includes(model.fusion);
    setExplored((prev) => {
      const newType = !prev.types.includes(model.type);
      if (!newType && (!squeezed || prev.squeezed)) return prev;
      return {
        types: newType ? [...prev.types, model.type] : prev.types,
        squeezed: prev.squeezed || squeezed,
      };
    });
  }, [model, setExplored]);

  const show = (preset) => {
    setLogMass(Math.log10(preset.mass));
    setStage(preset.stage ?? 'main');
    setSqueeze(1);
  };

  const followLesson = (action) => {
    const preset = PRESETS.find((x) => x.name === action.preset);
    show({ ...preset, stage: action.stage ?? preset.stage });
    setPanel(null);
  };

  const close = useCallback(() => setPanel(null), []);
  const toggle = (name) => setPanel((open) => (open === name ? null : name));

  const blackHole = model.type === 'Black Hole';
  const logMin = Math.log10(model.realisticRadius * model.minSqueeze);
  const logMax = Math.log10(model.realisticRadius * MAX_SQUEEZE);
  const squeezeText =
    Math.abs(model.squeeze - 1) < 0.005
      ? 'realistic size'
      : `${formatNumber(model.squeeze)}× ${model.squeeze < 1 ? 'compressed' : 'expanded'}`;
  const setLogRadius = (log) => {
    const next = 10 ** log / model.realisticRadius;
    setSqueeze(Math.abs(next - 1) < 0.03 ? 1 : next);
  };

  return (
    <div className="app-container">
      <main className="content" ref={ref}>
        <header>
          <h1>Stellar Mass Explorer</h1>
          <p>Explore the mass spectrum from planets to black holes</p>
          <div className="row">
            {[['learn', 'Learn'], ['challenge', 'Challenge']].map(([name, label]) => (
              <button key={name} className="button" aria-expanded={panel === name} onClick={() => toggle(name)}>
                {label}
              </button>
            ))}
          </div>
        </header>

        <section aria-labelledby="chart-heading">
          <h2 id="chart-heading">Mass-Temperature Diagram</h2>
          <MassChart width={width} model={model} />
        </section>

        <section className="control">
          <label htmlFor="mass">
            Mass (logarithmic scale): <span className="mass-value">{formatMass(mass)}</span>
          </label>
          <input id="mass" type="range" min={-10} max={2} step={0.01} value={logMass}
            aria-valuetext={`${formatMass(mass)}, ${model.type}`}
            onChange={(e) => setLogMass(Number(e.target.value))} />
        </section>

        <section className="presets" aria-label="Quick presets">
          <h2>Quick Presets</h2>
          <div className="row">
            {PRESETS.map((preset) => (
              <button key={preset.name} className="button"
                aria-pressed={Math.abs(Math.log10(preset.mass) - logMass) < 0.005 && preset.stage === model.stage && squeeze === 1}
                onClick={() => show(preset)}>
                {preset.name}
              </button>
            ))}
          </div>
          {model.stages.length > 1 && (
            <div className="row stages" role="group" aria-label="Life stage">
              <span className="stage-title">Life stage:</span>
              {model.stages.map((name) => (
                <button key={name} className="button small" aria-pressed={model.stage === name} onClick={() => setStage(name)}>
                  {stageLabel(name, mass)}
                </button>
              ))}
            </div>
          )}
        </section>

        <div className={`layout ${width > 768 ? 'wide' : ''}`}>
          <section className="view" aria-label="3D view">
            <div className="view-info">
              <strong>3D view</strong>
              <p role="status">{describeView(model)}</p>
              <p className="view-note">Schematic: size is on a logarithmic scale.</p>
              <div className="row">
                <button className="button small" aria-pressed={!moving} onClick={() => setMoving(!moving)}>
                  {moving ? 'Pause motion' : 'Play motion'}
                </button>
                {blackHole && (
                  <button className="button small" aria-pressed={disk} onClick={() => setDisk(!disk)}>
                    Accretion disk
                  </button>
                )}
              </div>
              {blackHole && disk && (
                <p className="view-note">The disk glows only while matter is falling in, for example from a companion star.</p>
              )}
            </div>
            <div className="view-canvas" role="img" aria-label={describeView(model)}>
              <ViewBoundary>
                <Suspense fallback={<p className="view-fallback">Loading the 3D view…</p>}>
                  <ObjectView model={model} disk={blackHole && disk} moving={moving} />
                </Suspense>
              </ViewBoundary>
            </div>
          </section>
          <Stats model={model} />
        </div>

        <section className={`control radius ${model.canSqueeze ? '' : 'disabled'}`}>
          <label htmlFor="radius">
            Radius (logarithmic scale): {model.irregular ? 'irregular' : formatRadius(model.radius)}
            {model.canSqueeze && <span className="squeeze"> ({squeezeText})</span>}
          </label>
          <input id="radius" type="range" min={logMin} max={logMax} step="any" value={Math.log10(model.radius)}
            aria-valuetext={`${formatRadius(model.radius)}, ${squeezeText}`}
            disabled={!model.canSqueeze} onChange={(e) => setLogRadius(Number(e.target.value))} />
          <div className="range-ends">
            <span>{formatRadius(10 ** logMin)}</span>
            <span>← Compress | Expand →</span>
            <span>{formatRadius(10 ** logMax)}</span>
          </div>
          <div className="row spread">
            <button className="button small" disabled={!model.canSqueeze} onClick={() => setSqueeze(model.minSqueeze)}>Max Compress</button>
            <button className="button small" disabled={!model.canSqueeze} onClick={() => setSqueeze(1)}>Realistic (1×)</button>
            <button className="button small" disabled={!model.canSqueeze} onClick={() => setSqueeze(MAX_SQUEEZE)}>Max Expand</button>
          </div>
          <p className="hint">
            {model.canSqueeze
              ? 'A thought experiment: squeeze the object and watch its core heat up and the fusion lines move.'
              : model.irregular
                ? 'Squeezing needs a round body (more mass).'
                : 'The size of a remnant is fixed by its physics.'}
          </p>
        </section>

        <details className="simplifications">
          <summary>About this model: what is simplified</summary>
          <ul>{SIMPLIFICATIONS.map((text) => <li key={text}>{text}</li>)}</ul>
          <p>
            1 M☉ is the mass of the Sun ({formatNumber(CONSTANTS.SOLAR_MASS_KG)} kg). Mass range shown: {formatNumber(MASS.MIN)} to {MASS.MAX} M☉.
          </p>
        </details>
      </main>

      <div className="toast" role="status">
        {progress.news?.map((badge) => (
          <div key={badge.id}>
            <span aria-hidden="true">{badge.icon}</span> Badge earned: <strong>{badge.name}</strong> (+{badge.points})
          </div>
        ))}
      </div>

      <LearnPanel
        isOpen={panel === 'learn'}
        onClose={close}
        lessons={ALL_LESSONS}
        progress={progress.lessons}
        setProgress={progress.setLessons}
        onAction={followLesson}
        renderTool={(name) => <LessonTool key={name} name={name} />}
      />
      <ChallengePanel
        isOpen={panel === 'challenge'}
        onClose={close}
        questions={ALL_QUESTIONS}
        quizState={progress.quiz}
        setQuizState={progress.setQuiz}
        badges={progress.badges}
        tier={progress.tier}
        onReset={progress.reset}
      />
    </div>
  );
}
