import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { PRESETS } from './physics.js';

const dir = new URL('./data/lessons/', import.meta.url);
const files = readdirSync(dir).map((f) => [f, JSON.parse(readFileSync(new URL(f, dir)))]);

describe('lesson data', () => {
  it('only points at presets that exist', () => {
    const names = PRESETS.map((p) => p.name);
    for (const [, data] of files) {
      for (const lesson of data.lessons ?? []) {
        for (const action of lesson.actions ?? []) expect(names).toContain(action.preset);
      }
    }
  });

  it('has one explained, correct answer per question, spread over all letters', () => {
    const counts = {};
    for (const [, data] of files) {
      for (const q of data.questions ?? []) {
        expect(q.explanation).toBeTruthy();
        expect(q.options.map((o) => o.id)).toContain(q.correctAnswer);
        expect(q.options.every((o) => o.text)).toBe(true);
        counts[q.correctAnswer] = (counts[q.correctAnswer] ?? 0) + 1;
      }
    }
    expect(counts).toEqual({ A: 3, B: 3, C: 3, D: 3 });
  });
});
