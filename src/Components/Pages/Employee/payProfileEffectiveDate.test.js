import { renderHook, waitFor } from "@testing-library/react";
import { employeeApiService } from "../../../services/employeeApiService";
import { payGroupApiService } from "../../../services/payGroupApiService";
import { payProfileChangeError, payProfileKey, savePayProfile } from "./employeeFormData";
import { payProfileToForm } from "./payProfileForm";
import useEmployeeEditLoader from "./useEmployeeEditLoader";

jest.mock("../../../services/employeeApiService", () => ({
  employeeApiService: { getBankAccount: jest.fn() },
}));
jest.mock("../../../services/payGroupApiService", () => ({
  payGroupApiService: {
    getEmployeePayProfile: jest.fn(),
    getPayGroup: jest.fn(),
    setEmployeePayProfile: jest.fn(),
  },
}));

const profile = {
  payGroupId: 8,
  monthlySalary: 30000,
  pfApplicable: true,
  esiApplicable: false,
  effectiveFrom: "2026-11-01",
  extra: { custom_amount: 125 },
};

beforeEach(() => {
  jest.clearAllMocks();
  employeeApiService.getBankAccount.mockResolvedValue(null);
  payGroupApiService.getEmployeePayProfile.mockResolvedValue(profile);
  payGroupApiService.getPayGroup.mockResolvedValue({
    profileFields: ["monthly_salary"],
    employeeFields: [],
  });
  payGroupApiService.setEmployeePayProfile.mockResolvedValue({});
});

test("edit loader displays the saved effective date and records the unchanged baseline", async () => {
  const setFormData = jest.fn();
  const setOriginalPayProfileKey = jest.fn();
  const setOriginalPayProfile = jest.fn();
  const getEmployeeById = () => ({ id: 270 });
  const { result } = renderHook(() => useEmployeeEditLoader({
    isEditMode: true,
    editingEmployeeId: "270",
    getEmployeeById,
    setFormData,
    setOriginalPayProfileKey,
    setOriginalPayProfile,
    setMaskedValues: jest.fn(),
  }));

  await waitFor(() => expect(result.current.loadingExisting).toBe(false));
  const form = setFormData.mock.calls[0][0];
  expect(form.payEffectiveFrom).toBe("2026-11-01");
  expect(setOriginalPayProfile).toHaveBeenCalledWith(profile);
  expect(setOriginalPayProfileKey).toHaveBeenCalledWith(payProfileKey(form));
});

test("a date-only change is detected and submitted without changing other profile values", async () => {
  const original = payProfileToForm(profile);
  const originalKey = payProfileKey(original);
  const changed = { ...original, payEffectiveFrom: "2026-12-01" };

  expect(payProfileKey(changed)).not.toBe(originalKey);
  expect(payProfileChangeError(changed, originalKey, original.payEffectiveFrom)).toBe("");
  expect(await savePayProfile(270, original, originalKey, profile)).toBe("");
  expect(payGroupApiService.setEmployeePayProfile).not.toHaveBeenCalled();
  expect(await savePayProfile(270, changed, originalKey, profile)).toBe("");
  expect(payGroupApiService.setEmployeePayProfile).toHaveBeenCalledWith(270, expect.objectContaining({
    payGroupId: 8,
    effectiveFrom: "2026-12-01",
    monthlySalary: 30000,
    pfApplicable: true,
    esiApplicable: false,
    extra: { custom_amount: 125 },
  }));
  expect(payGroupApiService.getPayGroup).not.toHaveBeenCalled();
});

test("a date-only change sends the effective date and original values to the profile endpoint", async () => {
  const actualApi = jest.requireActual("../../../services/payGroupApiService").payGroupApiService;
  payGroupApiService.setEmployeePayProfile.mockImplementation(actualApi.setEmployeePayProfile);
  const originalFetch = global.fetch;
  global.fetch = jest.fn().mockResolvedValue({
    ok: true, status: 200, text: async () => JSON.stringify({ id: 107, effective_from: "2026-12-01" }),
  });
  try {
    const original = payProfileToForm(profile);
    const changed = { ...original, payEffectiveFrom: "2026-12-01" };
    expect(await savePayProfile(270, changed, payProfileKey(original), profile)).toBe("");
    const [url, options] = global.fetch.mock.calls[0];
    expect(url).toMatch(/\/employees\/270\/pay-profile$/);
    expect(options.method).toBe("PUT");
    expect(JSON.parse(options.body)).toEqual(expect.objectContaining({
      effective_from: "2026-12-01", pay_group_id: 8, monthly_salary: 30000,
      pf_applicable: true, esi_applicable: false, extra: { custom_amount: 125 },
    }));
  } finally {
    global.fetch = originalFetch;
  }
});

test("same-date value changes are blocked and backend backdating errors are surfaced", async () => {
  const original = payProfileToForm(profile);
  const originalKey = payProfileKey(original);
  expect(payProfileChangeError({ ...original, payMonthlySalary: "31000" }, originalKey, original.payEffectiveFrom))
    .toMatch(/different effective date/);
  expect(payProfileChangeError(original, originalKey, original.payEffectiveFrom)).toBe("");
  expect(payProfileChangeError({ ...original, payMonthlySalary: "31000", payEffectiveFrom: "2026-12-01" },
    originalKey, original.payEffectiveFrom)).toBe("");

  payGroupApiService.setEmployeePayProfile.mockRejectedValue(new Error("effective_from is before the current profile"));
  const backdated = { ...original, payEffectiveFrom: "2026-10-01" };
  expect(await savePayProfile(270, backdated, originalKey, profile)).toMatch(/before the current profile/);
  expect(payGroupApiService.setEmployeePayProfile).toHaveBeenCalledWith(270, expect.objectContaining({
    effectiveFrom: "2026-10-01",
  }));
});
