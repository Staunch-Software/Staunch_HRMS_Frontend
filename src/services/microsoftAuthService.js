
import { apiPostJson, setAuthToken } from "./apiClient";
import { fetchCurrentUser } from "./authService";

export const loginWithMicrosoft = async (microsoftAccessToken) => {
  const response = await apiPostJson("/auth/microsoft/login", {
    microsoft_access_token: microsoftAccessToken,
  });

  if (!response?.access_token) {
    throw new Error("Microsoft login did not return an HRMS access token.");
  }

  setAuthToken(response.access_token);

  return await fetchCurrentUser();
};

export const linkMicrosoftAccount = async (microsoftAccessToken) => {
  return await apiPostJson("/auth/microsoft/link", {
    microsoft_access_token: microsoftAccessToken,
  });
};

// Asks the backend to send a Microsoft guest invitation to a registered personal
// email. The answer is always the same generic message, so it never says
// whether the email belongs to an employee.
export const requestGuestInvitation = async (email) => {
  const response = await apiPostJson("/auth/microsoft/guest-invitation", { email });
  return response?.message || "";
};

// Signs in an employee with the Microsoft token of their guest account.
export const loginWithMicrosoftGuest = async (microsoftAccessToken) => {
  const response = await apiPostJson("/auth/microsoft/guest-login", {
    microsoft_access_token: microsoftAccessToken,
  });

  if (!response?.access_token) {
    throw new Error("Microsoft guest login did not return an HRMS access token.");
  }

  setAuthToken(response.access_token);

  return await fetchCurrentUser();
};


