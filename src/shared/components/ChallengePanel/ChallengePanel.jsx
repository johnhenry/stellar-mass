import { useState } from 'react';
import Panel from '../Panel/Panel';
import './ChallengePanel.css';

export const EMPTY_QUIZ = {
  totalQuestions: 0,
  correctAnswers: 0,
  incorrectAnswers: 0,
  answeredQuestions: {},
  streaks: { current: 0, longest: 0 },
};

function answer(state, question, choice) {
  const correct = choice === question.correctAnswer;
  const current = correct ? state.streaks.current + 1 : 0;
  return {
    ...state,
    totalQuestions: state.totalQuestions + 1,
    correctAnswers: state.correctAnswers + (correct ? 1 : 0),
    incorrectAnswers: state.incorrectAnswers + (correct ? 0 : 1),
    answeredQuestions: correct
      ? { ...state.answeredQuestions, [question.id]: { correct } }
      : state.answeredQuestions,
    streaks: { current, longest: Math.max(state.streaks.longest, current) },
  };
}

/**
 * Quiz and badges.
 *
 * @param {Array} questions { id, question, options: [{id, text}], correctAnswer, explanation }
 * @param {Array} badges    { id, icon, name, description, points, earned }
 */
export default function ChallengePanel({
  isOpen,
  onClose,
  questions,
  quizState,
  setQuizState,
  badges,
  tier,
  onReset,
}) {
  const [choice, setChoice] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [shownId, setShownId] = useState(null); // keeps a solved question up
  const [showBadges, setShowBadges] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const unanswered = questions.filter((q) => !quizState.answeredQuestions[q.id]);
  const question = questions.find((q) => q.id === shownId) ?? unanswered[0];
  const solved = submitted && question && choice === question.correctAnswer;
  const answered = questions.length - unanswered.length;

  const clear = () => {
    setChoice(null);
    setSubmitted(false);
    setShownId(null);
  };

  const submit = () => {
    setSubmitted(true);
    setShownId(question.id);
    setQuizState((prev) => answer(prev, question, choice));
  };

  const reset = () => {
    onReset();
    clear();
    setConfirmReset(false);
  };

  const tries = quizState.correctAnswers + quizState.incorrectAnswers;
  const accuracy = tries ? Math.round((quizState.correctAnswers / tries) * 100) : 0;
  const earned = badges.filter((b) => b.earned);
  const points = earned.reduce((sum, b) => sum + b.points, 0);

  return (
    <Panel side="right" isOpen={isOpen} onClose={onClose} title="Challenge" icon="🏆" accentColor="#e67e22" width={420}>
      <div className="quiz-stats">
        {[
          [quizState.correctAnswers, 'Correct'],
          [`${accuracy}%`, 'Accuracy'],
          [quizState.streaks.longest, 'Best Streak'],
          [points, 'Points'],
        ].map(([value, label]) => (
          <div className="stat-card" key={label}>
            <div className="stat-value">{value}</div>
            <div className="stat-label">{label}</div>
          </div>
        ))}
      </div>

      <div className="tier-badge" style={{ borderColor: tier.color }}>
        <span className="tier-icon" aria-hidden="true">{tier.icon}</span>
        <span className="tier-name">{tier.name}</span>
      </div>

      <div className="panel-divider" />

      <div className="view-toggle">
        <button className={`toggle-btn ${showBadges ? '' : 'active'}`} aria-pressed={!showBadges} onClick={() => setShowBadges(false)}>
          Quiz Questions
        </button>
        <button className={`toggle-btn ${showBadges ? 'active' : ''}`} aria-pressed={showBadges} onClick={() => setShowBadges(true)}>
          Badges ({earned.length}/{badges.length})
        </button>
      </div>

      {showBadges ? (
        <div className="badges-container">
          <div className="badges-grid">
            {badges.map((badge) => (
              <div key={badge.id} className={`badge-card ${badge.earned ? 'earned' : 'locked'}`}>
                <div className="badge-icon" aria-hidden="true">{badge.icon}</div>
                <div className="badge-name">{badge.name}</div>
                <div className="badge-description">{badge.description}</div>
                <div className="badge-points">{badge.earned ? `+${badge.points} points` : 'Locked'}</div>
              </div>
            ))}
          </div>
        </div>
      ) : question ? (
        <div className="quiz-container">
          <div className="question-header">
            <span className="question-number">
              Question {solved ? answered : answered + 1} of {questions.length}
            </span>
            {quizState.streaks.current > 0 && (
              <span className="current-streak">🔥 {quizState.streaks.current} streak</span>
            )}
          </div>

          <div className="question-text">{question.question}</div>

          <div className="answer-options">
            {question.options.map((option) => {
              const selected = choice === option.id;
              const verdict = submitted && selected ? (solved ? 'correct' : 'incorrect') : '';
              return (
                <button
                  key={option.id}
                  className={`answer-option ${selected ? 'selected' : ''} ${verdict}`}
                  onClick={() => setChoice(option.id)}
                  aria-pressed={selected}
                  disabled={submitted}
                >
                  <span className="option-letter">{option.id}</span>
                  <span className="option-text">{option.text}</span>
                  {verdict && <span className="option-icon">{solved ? '✓' : '✗'}</span>}
                </button>
              );
            })}
          </div>

          {!submitted ? (
            <button className="submit-btn" onClick={submit} disabled={!choice}>Submit Answer</button>
          ) : (
            <>
              <div className={`feedback ${solved ? 'correct' : 'incorrect'}`} role="status">
                <span className="feedback-text">
                  {solved ? `Correct! ${question.explanation}` : 'Not quite. Try again!'}
                </span>
              </div>
              <button className="next-btn" onClick={clear}>
                {!solved ? 'Try Again' : unanswered.length ? 'Next Question' : 'Finish'}
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="panel-empty">
          <div className="panel-empty-icon" aria-hidden="true">🎊</div>
          <p>You&apos;ve answered all {questions.length} questions!</p>
        </div>
      )}

      <div className="panel-divider" />

      {confirmReset ? (
        <div className="view-toggle">
          <button className="reset-btn" onClick={reset}>Yes, erase my progress</button>
          <button className="toggle-btn" onClick={() => setConfirmReset(false)}>Keep it</button>
        </div>
      ) : (
        <button className="reset-btn" onClick={() => setConfirmReset(true)}>Reset All Progress</button>
      )}
    </Panel>
  );
}
