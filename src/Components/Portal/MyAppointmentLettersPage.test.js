import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import MyAppointmentLettersPage from "./MyAppointmentLettersPage";
import { appointmentLetterApi } from "../../services/appointmentLetterApi";

jest.mock("../../services/appointmentLetterApi", () => ({
  appointmentLetterApi: { mine: jest.fn(), download: jest.fn() },
}));
jest.mock("../../ui", () => ({
  Alert: ({ children }) => <div role="alert">{children}</div>,
  Button: ({ children, onClick }) => <button onClick={onClick}>{children}</button>,
  Card: ({ children }) => <section>{children}</section>,
  Page: ({ children }) => <main>{children}</main>,
  PageHeader: ({ subtitle }) => <p>{subtitle}</p>,
  formatDate: (value) => value,
}));

test("lists and downloads published letters returned for the employee", async () => {
  appointmentLetterApi.mine.mockResolvedValue([{ id: 8, version_number: 2, published_at: "2026-01-01" }]);
  appointmentLetterApi.download.mockResolvedValue();
  render(<MyAppointmentLettersPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Download PDF" }));
  await waitFor(() => expect(appointmentLetterApi.download).toHaveBeenCalledWith(8));
  expect(screen.getByText(/Version 2/)).toBeInTheDocument();
});
