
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


