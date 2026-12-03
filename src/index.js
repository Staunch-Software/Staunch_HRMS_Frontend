import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import reportWebVitals from './reportWebVitals';
import App from './App';
import { BrowserRouter } from 'react-router-dom';
import { ToastProvider } from './ui/Toast';
import { startPunchSync } from './services/mobileAttendance/queue';
import { startPhoneNotifications } from './services/phoneNotifications';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <App />
      </ToastProvider>
    </BrowserRouter>
  </React.StrictMode>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();

// App only: upload attendance punches queued offline (no-op in a browser).
startPunchSync();
// App only: show new notifications as phone notifications (no-op in a browser).
startPhoneNotifications();