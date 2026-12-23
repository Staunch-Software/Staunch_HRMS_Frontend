import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import moment from "moment";
import { apiDelete, apiGet, apiPostJson, apiPutJson } from "../../../../services/apiClient";
import ShiftManagementPage from "./ShiftManagementPage";

jest.mock("../../../../services/apiClient", () => ({
  apiGet: jest.fn(), apiPostJson: jest.fn(), apiDelete: jest.fn(), apiPutJson: jest.fn(),
}));

const shift = { id: 41, name: "Support", start_time: "21:00", end_time: "06:00", color: "#2aada1" };
const employee = { id: 5, name: "Priya", code: "Q005", active: true };
const month = moment().format("YYYY-MM");
const roster = { shifts: [shift], employees: [employee], assignments: [] };
const click = name => fireEvent.click(screen.getByRole("button", { name }));
const show = () => render(<MemoryRouter><ShiftManagementPage /></MemoryRouter>);

beforeEach(() => {
  jest.resetAllMocks();
  apiGet.mockResolvedValue(roster);
});

test("loads the selected month, offers retry and renders only saved shifts", async () => {
  apiGet.mockRejectedValueOnce(new Error("Roster unavailable"));
  show();
  await screen.findByText("Roster unavailable");
  click("Retry");
  await screen.findByText("Support");
  expect(apiGet).toHaveBeenCalledWith("/shifts?month=" + month);
  expect(screen.getByText(/21:00.*06:00.*1 day/)).toBeInTheDocument();
  click("Next month");
  await waitFor(() => expect(apiGet).toHaveBeenLastCalledWith("/shifts?month=" + moment().add(1, "month").format("YYYY-MM")));
  await screen.findByText("Support");
});

test("reports conflicts in the dialog and reloads from the server after editing", async () => {
  apiPutJson.mockRejectedValueOnce(new Error("Duplicate shift")).mockResolvedValueOnce({});
  show();
  await screen.findByText("Support");
  click("Edit Support");
  const input = screen.getByLabelText("Shift name");
  fireEvent.change(input, { target: { value: "Late" } });
  click("Save shift");
  await screen.findByText("Duplicate shift");
  expect(input).toHaveValue("Late");
  apiGet.mockResolvedValueOnce({ ...roster, shifts: [{ ...shift, name: "Late" }] });
  click("Save shift");
  await screen.findByText("Late");
  expect(apiPutJson).toHaveBeenCalledWith("/shifts/41", expect.objectContaining({ name: "Late" }));
  expect(apiGet).toHaveBeenCalledTimes(2);
});

test("uses employee and shift IDs for assignments and removes only the selected assignment", async () => {
  show();
  await screen.findByText("Support");
  click("Assign shift");
  const selector = screen.getByLabelText("Employee");
  fireEvent.keyDown(selector, { key: "ArrowDown", code: "ArrowDown" });
  fireEvent.click(await screen.findByText("Priya · Q005"));
  fireEvent.change(screen.getByLabelText("Shift"), { target: { value: "41" } });
  const assignment = { employee_id: 5, shift_id: 41, work_date: moment().format("YYYY-MM-DD") };
  apiGet.mockResolvedValueOnce({ ...roster, assignments: [{ id: 72, ...assignment }] });
  click("Save assignment");
  await screen.findByText("Shift assigned.");
  expect(apiPostJson).toHaveBeenCalledWith("/shifts/assignments", assignment);
  await screen.findByText("Support");
  if (screen.queryByRole("button", { name: "List view" })) click("List view");
  click("Remove Priya · Support");
  click("Remove assignment");
  await screen.findByText("Assignment removed.");
  expect(apiDelete).toHaveBeenCalledWith("/shifts/assignments/72");
  await screen.findByText("Support");
});


test("shows overnight shifts across years only in hourly views", () => {
  const { shiftEvent } = require("./RosterViews");
  const assignment = { id: 1, work_date: "2026-12-31" };
  const event = shiftEvent(assignment, shift, employee, true);
  expect(moment(event.start).format("YYYY-MM-DD HH:mm")).toBe("2026-12-31 21:00");
  expect(moment(event.end).format("YYYY-MM-DD HH:mm")).toBe("2027-01-01 06:00");
  expect(shiftEvent(assignment, shift, employee, false).allDay).toBe(true);
});

test("year totals open the selected roster month", async () => {
  show();
  await screen.findByText("Support");
  apiGet.mockResolvedValueOnce({...roster, daily:{[month+"-02"]:3}});
  fireEvent.click(screen.getByRole("radio", {name:"Year"}));
  fireEvent.click(await screen.findByText("3 shifts"));
  await screen.findByText("Support");
  expect(apiGet).toHaveBeenCalledWith("/shifts?month="+month+"&span=year");
  expect(apiGet).toHaveBeenLastCalledWith("/shifts?month="+month);
});

test("shift filters change the displayed total without modifying the roster", async () => {
  apiGet.mockResolvedValueOnce({...roster, shifts: [shift, {...shift, id:42, name:"Morning"}],
    assignments:[{id:88, shift_id:41, employee_id:5, work_date:month+"-01"}]});
  show();
  await screen.findByText("1 assignment");
  fireEvent.click(screen.getByLabelText("Show Support"));
  expect(screen.getByText("0 assignments")).toBeInTheDocument();
  click("Show all shifts");
  expect(screen.getByText("1 assignment")).toBeInTheDocument();
  expect(apiGet).toHaveBeenCalledTimes(1);
});

test("compact weeks mark both days of an overnight shift and open the tapped date", () => {
  const { shiftEvent, WeekStrip } = require("./RosterViews");
  const navigate = jest.fn();
  const anchor = moment("2026-12-31");
  const events = [shiftEvent({id: 1, work_date: "2026-12-31"}, shift, employee, true)];
  render(<WeekStrip {...{anchor, events, navigate}} />);
  expect(screen.getAllByRole("button")).toHaveLength(7);
  expect(screen.getByRole("button", { name: /31 December, 1 shift/ })).toHaveAttribute("aria-pressed", "true");
  click(/1 January, 1 shift/);
  expect(navigate).toHaveBeenCalledWith("2027-01-01");
});
