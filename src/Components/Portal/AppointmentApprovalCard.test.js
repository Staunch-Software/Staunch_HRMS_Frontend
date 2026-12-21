import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import AppointmentApprovalCard from "./AppointmentApprovalCard";
import { appointmentLetterApi, previewBlobUrl } from "../../services/appointmentLetterApi";

jest.mock("react-router-dom", () => ({ Link: "a" }), { virtual: true });

jest.mock("../../services/appointmentLetterApi", () => ({
  appointmentLetterApi: {
    pending: jest.fn(), review: jest.fn(), decideManager: jest.fn(),
  },
  previewBlobUrl: jest.fn(() => "blob:preview"),
}));

test("requires a submitted PDF review and rejection reason before decision", async () => {
  URL.revokeObjectURL = jest.fn();
  previewBlobUrl.mockReturnValue("blob:preview");
  appointmentLetterApi.pending.mockResolvedValue([
    { id: 7, employee: { name: "Example", employee_code: "EMP1" } },
  ]);
  appointmentLetterApi.review.mockResolvedValue({ pdf_base64: "JVBER", preview_token: "review-token" });
  appointmentLetterApi.decideManager.mockResolvedValue({ status: "REJECTED" });
  render(<AppointmentApprovalCard />);
  fireEvent.click(await screen.findByText("Review submitted PDF"));
  expect((await screen.findByTitle("Submitted Appointment Letter PDF")).outerHTML).toContain("blob:preview");
  expect(previewBlobUrl).toHaveBeenCalledWith("JVBER");
  expect(screen.getByRole("button", { name: "Reject" })).toBeDisabled();
  fireEvent.change(screen.getByLabelText("Comment (required for rejection)"), { target: { value: "Please correct" } });
  fireEvent.click(screen.getByRole("button", { name: "Reject" }));
  await waitFor(() => expect(appointmentLetterApi.decideManager).toHaveBeenCalledWith(7, {
    approve: false, comment: "Please correct", preview_token: "review-token",
  }));
});
