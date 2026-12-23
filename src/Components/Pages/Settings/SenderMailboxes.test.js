import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ToastProvider } from "../../../ui";
import SenderMailboxes from "./SenderMailboxes";
import { emailApiService } from "../../../services/emailApiService";

jest.mock("../../../services/emailApiService", () => ({
  emailApiService: {
    listSenders: jest.fn(), addSender: jest.fn(), updateSender: jest.fn(), deleteSender: jest.fn(), testSender: jest.fn(),
  },
}));

const HR = { id: 7, address: "hr@acme.test", display_name: "HR Department", use_for_direct: false, queued: 0 };
const PRIYA = { id: 8, address: "priya@acme.test", display_name: "Priya (HR)", use_for_direct: true, queued: 0 };
const listing = (senders, authMode = "PASSWORD") => ({
  main: { address: "hrms@acme.test", name: "Acme HRMS" }, senders, auth_mode: authMode, max_senders: 20,
});

const renderCard = (props = {}) => render(<ToastProvider><SenderMailboxes {...props} /></ToastProvider>);

beforeEach(() => {
  jest.clearAllMocks();
  emailApiService.listSenders.mockResolvedValue(listing([HR]));
});

test("lists the company's mailboxes and adds one for one-to-one messages", async () => {
  emailApiService.addSender.mockResolvedValue(listing([HR, PRIYA]));
  renderCard();
  expect(await screen.findByText("hr@acme.test")).toBeInTheDocument();
  expect(screen.getByText(/Automatic emails always come from hrms@acme.test/)).toBeInTheDocument();
  expect(screen.getByText(/One-to-one messages come from the main mailbox/)).toBeInTheDocument();
  expect(screen.getByText(/give\s+that user Send as permission/)).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Add mailbox" }));
  fireEvent.change(screen.getByLabelText(/Mailbox address/), { target: { value: " priya@acme.test " } });
  fireEvent.change(screen.getByLabelText(/Display name/), { target: { value: "Priya (HR)" } });
  fireEvent.click(screen.getByRole("switch", { name: /Use for one-to-one messages/ }));
  fireEvent.click(screen.getByRole("button", { name: "Save" }));

  await waitFor(() => expect(emailApiService.addSender).toHaveBeenCalledWith(
    { address: "priya@acme.test", display_name: "Priya (HR)", use_for_direct: true }));
  expect(await screen.findByText(/One-to-one messages come from Priya \(HR\) \(priya@acme.test\)/)).toBeInTheDocument();
});

test("tests a mailbox and shows the Microsoft app instructions for OAuth", async () => {
  emailApiService.listSenders.mockResolvedValue(listing([HR], "OAUTH2"));
  emailApiService.testSender.mockResolvedValue({ ok: false, message: "Authentication unsuccessful" });
  renderCard();
  expect(await screen.findByText(/Add-MailboxPermission/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Test" }));
  fireEvent.change(screen.getByLabelText("Send to"), { target: { value: "me@acme.test" } });
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
  expect(await screen.findByText("Authentication unsuccessful")).toBeInTheDocument();
  expect(emailApiService.testSender).toHaveBeenCalledWith(7, "me@acme.test");
});

test("is read-only until the email settings are saved", async () => {
  renderCard({ disabled: true });
  await screen.findByText("hr@acme.test");
  expect(screen.getByRole("button", { name: "Add mailbox" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Test" })).toBeDisabled();
});
