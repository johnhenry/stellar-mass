import { useEffect, useRef } from 'react';
import './Panel.css';

/**
 * Sidebar that slides in from one side. While closed it is inert, so nothing
 * in it can be focused or read out.
 */
export default function Panel({
  side = 'left',
  isOpen,
  onClose,
  title,
  icon,
  accentColor = '#8c7ae6',
  width = 400,
  children,
}) {
  const closeRef = useRef(null);

  // Move focus in on opening, and put it back on closing.
  useEffect(() => {
    if (!isOpen) return undefined;
    const opener = document.activeElement;
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleEscape = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  return (
    <>
      {isOpen && <div className="panel-overlay" onClick={onClose} aria-hidden="true" />}
      <aside
        className={`panel panel-${side} ${isOpen ? 'open' : ''}`}
        style={{ '--panel-width': `${width}px`, '--accent-color': accentColor }}
        aria-label={title}
        inert={!isOpen}
      >
        <div className="panel-header">
          <div className="panel-title">
            <span className="panel-icon" aria-hidden="true">{icon}</span>
            <h2>{title}</h2>
          </div>
          <button ref={closeRef} className="panel-close" onClick={onClose} aria-label={`Close ${title}`}>
            ✕
          </button>
        </div>
        <div className="panel-body">{children}</div>
      </aside>
    </>
  );
}
