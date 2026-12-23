import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";

const { TextDecoder, TextEncoder } = require("util");
global.TextDecoder = TextDecoder;
global.TextEncoder = TextEncoder;

const { MemoryRouter } = require("react-router-dom");
const Sidebar = require("./Sidebar").default;
const PageSearch = require("./PageSearch").default;
const { NAV_SECTIONS } = require("./navConfig");
const { useSite } = require("../../services/siteService");

jest.mock("../../services/siteService", () => ({
  ...jest.requireActual("../../services/siteService"),
  useSite: jest.fn(),
}));

function show(path = "/app/dashboard", props = {}) {
  render(<MemoryRouter initialEntries={[path]}><Sidebar {...props} /></MemoryRouter>);
}
const button = name => screen.getByRole("button", { name });

test("groups every HR destination under one module, including in compact mode", () => {
  show("/app/employee/add", { collapsed: true });
  expect(screen.queryByText("Departments")).not.toBeInTheDocument();
  for (const section of NAV_SECTIONS) {
    if (section.items.length === 1) {
      expect(screen.getByRole("link", { name: section.title })).toHaveAttribute("href", section.items[0].path);
      continue;
    }
    fireEvent.click(button(section.title));
    const panel = screen.getByRole("navigation", { name: section.title + " pages" });
    expect(within(panel).getAllByRole("link").map(link => link.getAttribute("href")))
      .toEqual(section.items.map(item => item.path));
    if (section.id === "people") {
      expect(within(panel).getByText("Employees").closest("a")).toHaveAttribute("aria-current", "page");
    }
    fireEvent.keyDown(document, { key: "Escape" });
    expect(panel).not.toBeInTheDocument();
  }
});

test("mobile back returns to modules and links keep the selected recruiting company", () => {
  const close = jest.fn();
  show("/app/recruitment/dashboard?company=12", { mobileOpen: true, onCloseMobile: close });
  fireEvent.click(button("Recruitment"));
  fireEvent.click(button("Back to modules"));
  expect(close).not.toHaveBeenCalled();
  fireEvent.click(button("Recruitment"));
  const vacancies = screen.getByRole("link", { name: "Vacancies" });
  expect(vacancies).toHaveAttribute("href", "/app/recruitment/openings?company=12");
  fireEvent.click(vacancies);
  expect(close).toHaveBeenCalledTimes(1);
});

test("disabled modules are absent from navigation, settings and search", () => {
  useSite.mockReturnValue({ modules: ["leave"] });
  show();
  expect(screen.queryByText("Recruitment")).not.toBeInTheDocument();
  expect(screen.queryByText("Payroll")).not.toBeInTheDocument();
  fireEvent.click(button("Settings"));
  expect(screen.queryByText("Pay Schedule")).not.toBeInTheDocument();
  expect(screen.getByText("Leave Types")).toBeInTheDocument();
  fireEvent.keyDown(document, { key: "Escape" });
  render(<MemoryRouter><PageSearch recruiter /></MemoryRouter>);
  const search = screen.getByRole("combobox");
  fireEvent.change(search, { target: { value: "payroll" } });
  expect(screen.queryByRole("option")).not.toBeInTheDocument();
  fireEvent.change(search, { target: { value: "leave types" } });
  expect(screen.getByRole("option")).toHaveTextContent("Leave Types");
});
