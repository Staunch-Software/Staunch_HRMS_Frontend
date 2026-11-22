import React from "react";
import { Calculator, FileSpreadsheet } from "lucide-react";
import { Badge } from "../../../ui";

// Where a run's figures came from, so nobody mistakes imported figures for engine-verified ones.
const SOURCE_INFO = {
  InAppCalculation: {
    label: "Calculated in-app",
    tone: "primary",
    icon: Calculator,
    title: "This run's figures were computed by the in-app payroll calculation engine.",
  },
  ExcelFinalUpload: {
    label: "Imported final figures",
    tone: "warning",
    icon: FileSpreadsheet,
    title:
      "This run's figures were imported directly from an uploaded final payroll sheet; the calculation engine was not used to produce them.",
  },
};

const RunSourceBadge = ({ source, size = "sm" }) => {
  const info = SOURCE_INFO[source];
  if (!info) return null;
  return (
    <Badge tone={info.tone} size={size} icon={info.icon} title={info.title}>
      {info.label}
      <span className="sr-only">. {info.title}</span>
    </Badge>
  );
};

export default RunSourceBadge;
