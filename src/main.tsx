import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Check if running in Electron
const isElectron = () => {
  return window.electronAPI?.isElectron || false;
};

// Initialize the React application
const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);

root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Log environment info
console.log('Running in Electron:', isElectron());
if (isElectron()) {
  window.electronAPI.getAppInfo().then(info => {
    console.log('App Info:', info);
  });
}