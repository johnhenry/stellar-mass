// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import App from './StellarMassApp.jsx';

vi.mock('./components/ObjectView.jsx', () => ({ default: () => null }));

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const click = (name) => fireEvent.click(screen.getByRole('button', { name }));
const stored = (key) => JSON.parse(localStorage.getItem(`stellar-mass:${key}`));
const stat = (label) => screen.getByText(label, { selector: 'dt' }).parentElement.textContent;
const challenge = () => within(screen.getByRole('complementary', { name: 'Challenge' }));
const learn = () => within(screen.getByRole('complementary', { name: 'Learn' }));

describe('the explorer', () => {
  it('shows the same radius whatever was viewed before', () => {
    render(<App />);
    click('Brown Dwarf');
    click('Earth');
    expect(stat('Radius')).toContain('6,370 km');
    click('Sun');
    expect(stat('Radius')).toContain('1 R☉');
  });

  it('keeps a deliberate squeeze while the mass slider moves, and presets clear it', () => {
    render(<App />);
    click('Max Compress');
    fireEvent.change(screen.getByLabelText(/^Mass \(logarithmic/), { target: { value: '0.2' } });
    expect(screen.getByLabelText(/^Radius \(logarithmic/).getAttribute('aria-valuetext')).toContain('compressed');
    click('Sun');
    expect(screen.getByLabelText(/^Radius \(logarithmic/).getAttribute('aria-valuetext')).toContain('realistic size');
  });

  it('offers the life stages of a star', () => {
    render(<App />);
    click('Remnant');
    expect(stat('Object type')).toContain('White Dwarf');
  });

  it('labels the x-axis with real powers of ten', () => {
    const { container } = render(<App />);
    expect([...container.querySelectorAll('.tick')].map((t) => t.textContent)).toContain('10⁻¹⁰');
  });
});

describe('panels', () => {
  it('keeps closed panels out of reach', () => {
    render(<App />);
    const panel = screen.getByRole('complementary', { name: 'Learn' });
    expect(panel.hasAttribute('inert')).toBe(true);
    click('Learn');
    expect(panel.hasAttribute('inert')).toBe(false);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(panel.hasAttribute('inert')).toBe(true);
  });

  it('writes lesson progress once, not in a loop', async () => {
    const write = vi.spyOn(Storage.prototype, 'setItem');
    render(<App />);
    write.mockClear();
    click('Learn');
    await act(() => new Promise((r) => setTimeout(r, 100)));
    expect(write.mock.calls.filter(([k]) => k === 'stellar-mass:lesson-progress')).toHaveLength(1);
    write.mockRestore();
  });

  it('uses only its own storage keys', () => {
    render(<App />);
    click('Learn');
    fireEvent.click(learn().getByRole('button', { name: 'Mark Complete' }));
    const keys = Object.keys(localStorage);
    expect(keys.length).toBeGreaterThan(0);
    expect(keys.every((k) => k.startsWith('stellar-mass:'))).toBe(true);
    expect(stored('badges')).toContain('first-lesson');
  });

  it('drives the explorer from a lesson', () => {
    render(<App />);
    click('Learn');
    fireEvent.click(learn().getByRole('button', { name: 'Show Earth' }));
    expect(stat('Object type')).toContain('Rocky Planet');
  });

  it('does not reveal the answer after a wrong try', () => {
    render(<App />);
    click('Challenge');
    const panel = challenge();
    fireEvent.click(panel.getByRole('button', { name: /How bright/ }));
    fireEvent.click(panel.getByRole('button', { name: 'Submit Answer' }));
    expect(panel.getByRole('button', { name: /amount of matter/ }).className).not.toContain('correct');
    fireEvent.click(panel.getByRole('button', { name: 'Try Again' }));
    fireEvent.click(panel.getByRole('button', { name: /amount of matter/ }));
    fireEvent.click(panel.getByRole('button', { name: 'Submit Answer' }));
    expect(panel.getByText(/Correct! Mass is/)).toBeTruthy();
    expect(stored('badges')).toContain('first-correct');
    fireEvent.click(panel.getByRole('button', { name: 'Next Question' }));
    expect(panel.getByText("Why don't planets shine like stars?")).toBeTruthy();
  });
});
