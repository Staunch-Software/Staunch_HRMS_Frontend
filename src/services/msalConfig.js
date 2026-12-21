
import { LogLevel } from "@azure/msal-browser";

const tenantId = process.env.REACT_APP_MICROSOFT_TENANT_ID;
const clientId = process.env.REACT_APP_MICROSOFT_CLIENT_ID;

if (!tenantId || !clientId) {
  throw new Error(
    "Microsoft SSO is not configured. Check the Microsoft settings in .env.local."
  );
}

export const msalConfig = {
  auth: {
    clientId,
    authority: `https://login.microsoftonline.com/${tenantId}`,
    redirectUri: `${window.location.origin}/redirect.html`,
    postLogoutRedirectUri: `${window.location.origin}/`,
  },
  cache: {
    cacheLocation: "localStorage",
    storeAuthStateInCookie: false,
  },
  system: {
    loggerOptions: {
      logLevel: LogLevel.Warning,
      piiLoggingEnabled: false,
      loggerCallback: (level, message, containsPii) => {
        if (containsPii) return;

        if (level === LogLevel.Error) console.error(message);
        else if (level === LogLevel.Warning) console.warn(message);
      },
    },
  },
};

export const loginRequest = {
  scopes: [`api://${clientId}/access_as_user`],
};

