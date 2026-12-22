import React from "react";
import { Badge } from "../../ui";
import { docTone, itemMeta, requestTone, stepMeta } from "../../services/resignationApiService";

export const RequestStatusPill = ({ status, label, size }) => (
  <Badge tone={requestTone(status)} dot size={size}>{label || status}</Badge>
);

export const StepPill = ({ status, size }) => {
  const meta = stepMeta(status);
  return <Badge tone={meta.tone} dot size={size}>{meta.label}</Badge>;
};

export const ItemPill = ({ status, size }) => {
  const meta = itemMeta(status);
  return <Badge tone={meta.tone} dot size={size}>{meta.label}</Badge>;
};

export const DocStatusPill = ({ status, label, size }) => (
  <Badge tone={docTone(status)} dot size={size}>{label || status}</Badge>
);
