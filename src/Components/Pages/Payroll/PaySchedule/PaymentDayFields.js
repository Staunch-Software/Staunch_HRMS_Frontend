// Payment day controls; which ones show depends on the pay frequency.
import React from "react";
import { DateInput, FormField, Select } from "../../../../ui";
import { DAY_OPTIONS, MONTHLY_DAY_OPTIONS, WEEKDAY_OPTIONS } from "./scheduleForm";

const PaymentDayFields = ({ frequency, rule, onChange, errorFor }) => {
  if (frequency === "Monthly") {
    const value = rule?.type === "LastDayOfMonth" ? "LastDayOfMonth" : rule?.dayOfMonth ? String(rule.dayOfMonth) : "";
    return (
      <FormField label="Payment day" required>
        <Select
          id="paymentDay"
          options={MONTHLY_DAY_OPTIONS}
          value={value}
          onChange={(v) =>
            onChange(v === "LastDayOfMonth" ? { type: "LastDayOfMonth", dayOfMonth: null } : { type: "SpecificDay", dayOfMonth: v })
          }
          placeholder="Select day"
        />
      </FormField>
    );
  }

  if (frequency === "Semi-Monthly") {
    return (
      <>
        <FormField label="First payment day" required error={errorFor("dayOfMonth")}>
          <Select
            id="dayOfMonth"
            options={DAY_OPTIONS}
            value={rule?.dayOfMonth ? String(rule.dayOfMonth) : ""}
            onChange={(v) => onChange({ dayOfMonth: v ?? "" })}
            placeholder="Day 1"
            isClearable
          />
        </FormField>
        <FormField label="Second payment day" required error={errorFor("dayOfMonth2")}>
          <Select
            id="dayOfMonth2"
            options={DAY_OPTIONS}
            value={rule?.dayOfMonth2 ? String(rule.dayOfMonth2) : ""}
            onChange={(v) => onChange({ dayOfMonth2: v ?? "" })}
            placeholder="Day 2"
            isClearable
          />
        </FormField>
      </>
    );
  }

  const weekday = (
    <FormField label="Payment day" required>
      <Select
        id="paymentDay"
        options={WEEKDAY_OPTIONS}
        value={rule?.dayOfWeek || "Friday"}
        onChange={(v) => onChange({ dayOfWeek: v })}
      />
    </FormField>
  );

  if (frequency === "Weekly") return weekday;

  if (frequency === "Bi-Weekly") {
    return (
      <>
        {weekday}
        <FormField label="First pay date" required error={errorFor("firstPayDate")}>
          <DateInput
            id="firstPayDate"
            value={rule?.firstPayDate || ""}
            onChange={(e) => onChange({ firstPayDate: e.target.value })}
            required
          />
        </FormField>
      </>
    );
  }

  return null;
};

export default PaymentDayFields;
