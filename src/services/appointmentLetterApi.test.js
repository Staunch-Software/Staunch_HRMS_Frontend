import { appointmentLetterApi } from "./appointmentLetterApi";
import { apiGetBlob, triggerBlobDownload } from "./apiClient";

jest.mock("./apiClient", () => ({
  apiGetBlob: jest.fn(),
  triggerBlobDownload: jest.fn(),
}));

test("downloads the employee's published appointment letter", async () => {
  const blob = new Blob(["PDF"], { type: "application/pdf" });
  apiGetBlob.mockResolvedValue({ blob, filename: "letter.pdf" });

  await appointmentLetterApi.download(8);

  expect(apiGetBlob).toHaveBeenCalledWith("/me/appointment-letters/8/pdf", "appointment-letter.pdf");
  expect(triggerBlobDownload).toHaveBeenCalledWith(blob, "letter.pdf");
});
