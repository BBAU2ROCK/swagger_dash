import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

console.log('Renderer process starting...');

window.addEventListener('error', (event) => {
    console.error('Renderer Error Captured:', event.error);
    // Only alert if it's a critical crash to avoid annoying the user
    if (!document.getElementById('root')?.innerHTML) {
        alert('Critical Renderer Error: ' + event.message);
    }
});

window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled Promise Rejection:', event.reason);
});

const rootElement = document.getElementById('root');
if (rootElement) {
    ReactDOM.createRoot(rootElement).render(
        <React.StrictMode>
            <App />
        </React.StrictMode>
    );
    console.log('Full App Rendered');
} else {
    console.error('Root element not found in index.html');
}
