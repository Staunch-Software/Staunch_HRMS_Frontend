// Small "Reveal" button shown in the field of a masked Aadhaar / PAN / account number
// in the edit wizard (used as the TextInput suffix). `masked` comes from AddEmployeeFlow (null in add mode).
import React, { useState } from "react";
import { Eye } from "lucide-react";
import Button from "../../../ui/Button";

// True while the field still holds the masked value it was loaded with,
// i.e. the user has not changed it (so validation is skipped and the
// backend keeps the stored value).
export const keepsMaskedValue = (masked, data, field) =>
  !!masked && !!data[field] && data[field] === masked.values[field];

const RevealButton = ({ masked, data, field, label = "value" }) => {
  const [busy, setBusy] = useState(false);
  if (!keepsMaskedValue(masked, data, field)) return null;

  const handleClick = async () => {
    setBusy(true);
    try {
      await masked.reveal(field);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button variant="link" size="sm" iconLeft={Eye} onClick={handleClick} loading={busy} aria-label={`Reveal ${label}`}>
      {busy ? "Loading" : "Reveal"}
    </Button>
  );
};

// TextInput `suffix` for a maskable field: the Reveal button, or nothing.
export const revealSuffix = (masked, data, field, label) =>
  keepsMaskedValue(masked, data, field) ? <RevealButton masked={masked} data={data} field={field} label={label} /> : undefined;

export default RevealButton;
