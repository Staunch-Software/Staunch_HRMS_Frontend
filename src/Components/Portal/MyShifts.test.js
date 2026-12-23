import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { apiGet } from "../../services/apiClient";
import MyShifts from "./MyShifts";

jest.mock("../../services/apiClient", () => ({ apiGet: jest.fn() }));

test("loads personal shifts, including future months, without requesting other employees", async () => {
  apiGet.mockResolvedValueOnce([]).mockResolvedValueOnce([
    { work_date: "2027-01-01", name: "Support", start_time: "21:00", end_time: "05:00", color: "#5262d4" },
  ]);
  render(<MyShifts attendanceMonth="2026-12" />);
  expect(await screen.findByText("No shifts assigned for this month.")).toBeInTheDocument();
  expect(apiGet).toHaveBeenCalledWith("/me/shifts?month=2026-12");
  fireEvent.change(screen.getByLabelText("Roster month"), { target: { value: "2027-01" } });
  expect(await screen.findByText("Support")).toBeInTheDocument();
  expect(screen.getByText(/05:00.*next day/)).toBeInTheDocument();
  expect(apiGet).toHaveBeenLastCalledWith("/me/shifts?month=2027-01");
});
