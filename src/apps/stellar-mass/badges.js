/** Stellar Mass Explorer's own badges. */

const lessonsDone = (s, grade) =>
  s.lessons.filter((l) => (!grade || l.id.startsWith(`${grade}-lesson`)) && s.progress[l.id]?.completed)
    .length;

const gradeDone = (s, grade) =>
  lessonsDone(s, grade) === s.lessons.filter((l) => l.id.startsWith(`${grade}-lesson`)).length;

const seen = (s, ...types) => types.every((t) => s.explored.types.includes(t));

export const BADGES = [
  { id: 'first-lesson', icon: '🌟', name: 'Getting Started', description: 'Complete your first lesson', points: 10, test: (s) => lessonsDone(s) >= 1 },
  { id: 'elementary', icon: '🎓', name: 'Cloud Collapser', description: 'Complete all beginner lessons', points: 30, test: (s) => gradeDone(s, 'elementary') },
  { id: 'middle', icon: '🔥', name: 'Main Sequence', description: 'Complete all intermediate lessons', points: 50, test: (s) => gradeDone(s, 'middle-school') },
  { id: 'high', icon: '🌀', name: 'Event Horizon', description: 'Complete all advanced lessons', points: 75, test: (s) => gradeDone(s, 'high-school') },
  { id: 'all-lessons', icon: '👑', name: 'Stellar Scholar', description: 'Complete every lesson', points: 100, test: (s) => lessonsDone(s) === s.lessons.length },
  { id: 'first-correct', icon: '✅', name: 'First Light', description: 'Answer a question correctly', points: 5, test: (s) => s.quiz.correctAnswers >= 1 },
  { id: 'streak-3', icon: '🎲', name: 'Triple Alpha', description: '3 correct answers in a row', points: 10, test: (s) => s.quiz.streaks.longest >= 3 },
  { id: 'streak-6', icon: '⚡', name: 'Chain Reaction', description: '6 correct answers in a row', points: 25, test: (s) => s.quiz.streaks.longest >= 6 },
  { id: 'all-correct', icon: '🏆', name: 'Quiz Supernova', description: 'Solve all 12 questions', points: 75, test: (s) => s.quiz.correctAnswers >= s.questions },
  { id: 'flawless', icon: '💎', name: 'Diamond Core', description: 'Solve every question without a wrong answer', points: 100, test: (s) => s.quiz.correctAnswers >= s.questions && s.quiz.incorrectAnswers === 0 },
  { id: 'failed-star', icon: '🟤', name: 'Not Quite a Star', description: 'Visit a brown dwarf', points: 10, test: (s) => seen(s, 'Brown Dwarf') },
  { id: 'remnants', icon: '⚰️', name: 'Stellar Graveyard', description: 'See a white dwarf, a neutron star and a black hole', points: 30, test: (s) => seen(s, 'White Dwarf', 'Neutron Star', 'Black Hole') },
  { id: 'squeeze', icon: '🗜️', name: 'Pressure Cooker', description: 'Squeeze a planet or brown dwarf until hydrogen fuses', points: 30, test: (s) => s.explored.squeezed },
  { id: 'spectrum', icon: '🌈', name: 'Whole Spectrum', description: 'Visit every kind of planet, dwarf, star and remnant', points: 50, test: (s) => seen(s, 'Rocky Planet', 'Giant Planet', 'Brown Dwarf', 'Red Dwarf Star', 'Sun-like Star', 'Intermediate-mass Star', 'Massive Star', 'White Dwarf', 'Neutron Star', 'Black Hole') },
];

export function tierFor(points) {
  const share = points / BADGES.reduce((sum, b) => sum + b.points, 0);
  if (share >= 1) return { name: 'Grand Master', icon: '👑', color: '#FFD700' };
  if (share >= 0.6) return { name: 'Expert', icon: '⭐', color: '#CD7F32' };
  if (share >= 0.3) return { name: 'Advanced', icon: '🌟', color: '#4ade80' };
  if (points > 0) return { name: 'Beginner', icon: '🌱', color: '#a78bfa' };
  return { name: 'Newcomer', icon: '🐣', color: '#9ca3af' };
}
