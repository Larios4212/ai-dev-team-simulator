import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// Inject global styles
const style = document.createElement('style');
style.textContent = `
  *, *::before, *::after {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  html, body, #root {
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #080812;
  }

  /* Custom scrollbar */
  ::-webkit-scrollbar {
    width: 4px;
    height: 4px;
  }
  ::-webkit-scrollbar-track {
    background: transparent;
  }
  ::-webkit-scrollbar-thumb {
    background: #2a2a3a;
    border-radius: 2px;
  }
  ::-webkit-scrollbar-thumb:hover {
    background: #4a4a6a;
  }

  /* Blinking cursor animation */
  @keyframes blink {
    0%, 100% { opacity: 1; }
    50%       { opacity: 0; }
  }
  .blink {
    animation: blink 1s step-end infinite;
  }

  /* Selection */
  ::selection {
    background: #6B5BFF44;
    color: #fff;
  }
`;
document.head.appendChild(style);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
