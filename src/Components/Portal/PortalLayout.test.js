import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import PortalLayout from "./PortalLayout";

jest.mock("react-router-dom", () => ({
  Link: ({ to, children, ...props }) => <a href={to} {...props}>{children}</a>,
  NavLink: ({ to, children }) => <a href={to}>{children}</a>,
  Outlet: () => null,
  useLocation: () => ({ pathname: "/portal/appointment-letters" }),
  useNavigate: () => jest.fn(),
}), { virtual: true });
jest.mock("../Pages/MainLayout", () => ({
  useShellState: () => ({
    collapsed: false, mobileOpen: false, toggleCollapsed: jest.fn(),
    closeMobile: jest.fn(), openMobile: jest.fn(),
  }),
}));
jest.mock("../../services/authService", () => ({
  fetchCurrentUser: () => Promise.resolve({}),
  getStoredUser: () => ({}),
  isHr: () => false,
  logout: jest.fn(),
}));
jest.mock("../../services/mobileAttendance/native", () => ({ isNativeApp: () => false }));
jest.mock("../../services/appointmentLetterApi", () => ({
  appointmentLetterApi: { pending: () => Promise.resolve([]) },
}));
jest.mock("../Shared/NotificationBell", () => () => null);
jest.mock("../Shared/ProfileMenu", () => () => null);

test("shows the singular appointment letter label in the menu and page title", async () => {
  render(<PortalLayout />);

  expect(screen.getByRole("link", { name: "My Appointment Letter" }))
    .toHaveAttribute("href", "/portal/appointment-letters");
  expect(screen.getByRole("heading", { name: "My Appointment Letter" })).toBeInTheDocument();
  expect(screen.queryByText("My Appointment Letters")).not.toBeInTheDocument();
  await waitFor(() => expect(document.title).toBe("My Appointment Letter · Staunch HRMS"));
});
