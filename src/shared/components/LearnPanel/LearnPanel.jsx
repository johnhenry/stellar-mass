import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import Panel from '../Panel/Panel';
import './LearnPanel.css';

/**
 * Lessons with progress tracking.
 *
 * @param {Array}    lessons    { id, number, title, difficulty, content, actions?, tool? }
 * @param {Object}   progress   { [lessonId]: { viewed, completed } }
 * @param {Function} setProgress
 * @param {Function} onAction   called with an entry of a lesson's `actions`
 * @param {Function} renderTool draws a lesson's `tool`
 */
export default function LearnPanel({
  isOpen,
  onClose,
  lessons,
  progress,
  setProgress,
  onAction,
  renderTool,
}) {
  const [index, setIndex] = useState(0);
  const contentRef = useRef(null);
  const lesson = lessons[index];
  const completed = lessons.filter((l) => progress[l.id]?.completed).length;
  const isDone = (id) => Boolean(progress[id]?.completed);

  useEffect(() => {
    if (!isOpen || !lesson) return;
    setProgress((prev) =>
      prev[lesson.id]?.viewed
        ? prev
        : { ...prev, [lesson.id]: { ...prev[lesson.id], viewed: true } },
    );
  }, [isOpen, lesson, setProgress]);

  const select = (next) => {
    setIndex(next);
    contentRef.current?.scrollIntoView?.({ block: 'start' });
  };

  const markComplete = () =>
    setProgress((prev) => ({
      ...prev,
      [lesson.id]: { ...prev[lesson.id], completed: true, completedAt: new Date().toISOString() },
    }));

  return (
    <Panel side="left" isOpen={isOpen} onClose={onClose} title="Learn" icon="📚" width={420}>
      <div className="panel-section-title">
        Lessons ({completed}/{lessons.length} completed)
      </div>
      <div className="lesson-list">
        {lessons.map((item, i) => (
          <button
            key={item.id}
            className={`lesson-card ${index === i ? 'active' : ''} ${isDone(item.id) ? 'completed' : ''}`}
            onClick={() => select(i)}
            aria-current={index === i}
            aria-label={`Lesson ${item.number}: ${item.title}${isDone(item.id) ? ', completed' : ''}`}
          >
            <span className="lesson-number">{isDone(item.id) ? '✓' : item.number}</span>
            <span className="lesson-info">
              <span className="lesson-title">{item.title}</span>
              <span className="lesson-difficulty">{item.difficulty}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="panel-divider" />

      {lesson && (
        <div className="lesson-content" ref={contentRef}>
          <div className="lesson-header">
            <div>
              <h3>Lesson {lesson.number}: {lesson.title}</h3>
              <span className="lesson-difficulty-badge">{lesson.difficulty}</span>
            </div>
            {isDone(lesson.id) ? (
              <span className="completed-badge">✓ Completed</span>
            ) : (
              <button className="mark-complete-btn" onClick={markComplete}>Mark Complete</button>
            )}
          </div>

          <div className="lesson-body">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{lesson.content.join('\n')}</ReactMarkdown>
          </div>

          {lesson.tool && renderTool?.(lesson.tool)}

          {lesson.actions && (
            <div className="lesson-actions">
              {lesson.actions.map((action) => (
                <button key={action.label} className="lesson-action" onClick={() => onAction(action)}>
                  {action.label}
                </button>
              ))}
            </div>
          )}

          <div className="lesson-navigation">
            <button className="nav-button" disabled={index === 0} onClick={() => select(index - 1)}>
              ← Previous Lesson
            </button>
            <button className="nav-button" disabled={index === lessons.length - 1} onClick={() => select(index + 1)}>
              Next Lesson →
            </button>
          </div>
        </div>
      )}
    </Panel>
  );
}
