// Microsoft sign-in with this company's own Microsoft Entra app. The app
// IDs come from the server (Settings > Sign-in), so the Microsoft library is
// loaded only when someone clicks a Microsoft button.
import { apiGet } from "./apiClient";

let client = null;

export const fetchSignInOptions = () => apiGet("/auth/sign-in-options");

const clientFor = async ({ tenant_id: tenantId, client_id: clientId }) => {
  const key = `${tenantId}/${clientId}`;
  if (client?.key === key) return client.app;
  const { PublicClientApplication } = await import("@azure/msal-browser");
  const app = new PublicClientApplication({
    auth: {
      clientId,
      authority: `https://login.microsoftonline.com/${tenantId}`,
      redirectUri: `${window.location.origin}/redirect.html`,
    },
    cache: { cacheLocation: "sessionStorage" },
  });
  await app.initialize();
  client = { key, app };
  return app;
};

export const isCancelled = (err) => ["user_cancelled", "popup_window_error"].includes(err?.errorCode);

// Opens the Microsoft sign-in window and resolves to an access token for HRMS.
export const microsoftAccessToken = async (microsoft, { loginHint } = {}) => {
  const app = await clientFor(microsoft);
  const result = await app.loginPopup({
    scopes: [`api://${microsoft.client_id}/access_as_user`],
    prompt: "select_account",
    loginHint,
  });
  return result.accessToken;
};
