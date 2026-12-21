
import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import reportWebVitals from './reportWebVitals';
import App from './App';
import { BrowserRouter } from 'react-router-dom';
import { ToastProvider } from './ui/Toast';
import { startPunchSync } from './services/mobileAttendance/queue';
import { startPhoneNotifications } from './services/phoneNotifications';
import { MsalProvider } from '@azure/msal-react';
import { msalInstance } from './services/msalInstance';

const root = ReactDOM.createRoot(document.getElementById('root'));

const initializeApp = async () => {
  try {
    await msalInstance.initialize();

    const response = await msalInstance.handleRedirectPromise();

    if (response?.account) {
      msalInstance.setActiveAccount(response.account);
    } else {
      const accounts = msalInstance.getAllAccounts();

      if (accounts.length > 0) {
        msalInstance.setActiveAccount(accounts[0]);
      }
    }

    root.render(
      <React.StrictMode>
        <MsalProvider instance={msalInstance}>
          <BrowserRouter>
            <ToastProvider>
              <App />
            </ToastProvider>
          </BrowserRouter>
        </MsalProvider>
      </React.StrictMode>
    );

    reportWebVitals();

    startPunchSync();
    startPhoneNotifications();
  } catch (error) {
    console.error('Application initialization failed:', error);
  }
};

initializeApp();


