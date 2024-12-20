import { type CSSProperties } from 'react';

const overlayStyle: CSSProperties = {
  position: 'fixed',
  top: 0,
  left: 0,
  width: '100vw',
  height: '100vh',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: '#343541',
  zIndex: 9999,
};

const containerStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: '3rem',
};

const spinnerStyle: CSSProperties = {
  animation: 'spin 1s linear infinite',
};

const textStyle: CSSProperties = {
  color: 'white',
  fontSize: '1.25rem',
  fontWeight: 500,
  letterSpacing: '0.1em',
};

export function LoadingSpinner() {
  return (
    <div className="loading-overlay">
      <div className="loading-container">
        <svg 
          className="loading-spinner"
          viewBox="0 0 120 120" 
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle
            cx="60"
            cy="60"
            r="54"
            stroke="rgba(255, 255, 255, 0.2)"
            strokeWidth="8"
            fill="none"
          />
          <circle
            cx="60"
            cy="60"
            r="54"
            stroke="white"
            strokeWidth="8"
            fill="none"
            strokeDasharray="85 255"
            strokeLinecap="round"
          />
        </svg>
        <div className="loading-text">
          Initializing...
        </div>
      </div>
    </div>
  );
}