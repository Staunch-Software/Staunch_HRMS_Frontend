import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";

const { TextDecoder, TextEncoder } = require("util");
global.TextDecoder = TextDecoder;
global.TextEncoder = TextEncoder;

const { MemoryRouter, Route, Routes } = require("react-router-dom");
const RecruitmentPage = require("./RecruitmentPage").default;
const api = require("./recruitmentApi");

jest.mock("./recruitmentApi", () => ({
  listCompanies: jest.fn().mockResolvedValue([
    { id: 1, name: "Alpha", role: "HR" },
    { id: 2, name: "Beta", role: "HR" },
  ]),
  listDepartments: jest.fn().mockResolvedValue([]),
  listRequests: jest.fn().mockResolvedValue({ items: [], total: 0 }),
  listOpenings: jest.fn().mockResolvedValue({ items: [], total: 0 }),
}));

test("keeps the selected company when leaving hiring requests for vacancies", async () => {
  api.listCompanies.mockResolvedValue([
    { id: 1, name: "Alpha", role: "HR" },
    { id: 2, name: "Beta", role: "HR" },
  ]);
  api.listDepartments.mockResolvedValue([]);
  api.listRequests.mockResolvedValue({ items: [], total: 0 });
  api.listOpenings.mockResolvedValue({ items: [], total: 0 });
  render(
    <MemoryRouter initialEntries={["/app/recruitment/requests"]}>
      <Routes>
        <Route path="/app/recruitment/requests" element={<RecruitmentPage />} />
        <Route path="/app/recruitment/openings" element={<RecruitmentPage showOpenings />} />
      </Routes>
    </MemoryRouter>
  );
  const selector = await screen.findByLabelText("Company");
  fireEvent.change(selector, { target: { value: "2" } });
  fireEvent.change(screen.getByLabelText("Recruitment page"), { target: { value: "openings" } });
  expect(await screen.findByText("No vacancies yet")).toBeTruthy();
  expect(api.listOpenings).toHaveBeenLastCalledWith(2, 0);
  expect(screen.getByLabelText("Company").value).toBe("2");
});
