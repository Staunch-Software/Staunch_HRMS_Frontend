import React from "react";
import { Calculator, History, ListOrdered, Settings2, Table2, UserRoundPen } from "lucide-react";
import { Tabs } from "../../../../ui";
import { issuesFor } from "./definitionUtils";
import OverviewTab from "./OverviewTab";
import LinesTab from "./LinesTab";
import RatesTab from "./RatesTab";
import EmployeeFieldsTab from "./EmployeeFieldsTab";
import HistoryTab from "./HistoryTab";
import TestPanel from "./TestPanel";

const EditorTabs = ({
  tab, setTab, group, draft, clean, meta, setMeta, patch, reference, validation, lineEdit, setLineEdit, onRestore,
}) => {
  const errors = validation.errors;
  const count = (...sections) => sections.reduce((n, s) => n + issuesFor(errors, s).length, 0);
  const label = (text, n) => (n ? `${text} (${n} error${n === 1 ? "" : "s"})` : text);
  const items = [
    { value: "overview", label: "Overview", icon: Settings2 },
    { value: "lines", label: label("Lines", count("lines")), icon: ListOrdered, count: draft.lines.length },
    { value: "rates", label: label("Rates & tables", count("constants", "lookups")), icon: Table2 },
    { value: "fields", label: label("Employee fields", count("employee_fields")), icon: UserRoundPen },
    { value: "test", label: "Test calculator", icon: Calculator },
    { value: "history", label: "History", icon: History },
  ];

  return (
    <>
      <Tabs items={items} value={tab} onChange={setTab} ariaLabel="Pay group builder" />
      {tab === "overview" && <OverviewTab draft={draft} patch={patch} meta={meta} setMeta={setMeta} errors={errors} />}
      {tab === "lines" && (
        <LinesTab
          draft={draft} patch={patch} reference={reference} errors={errors} lineEdit={lineEdit} setLineEdit={setLineEdit}
        />
      )}
      {tab === "rates" && <RatesTab draft={draft} patch={patch} errors={errors} />}
      {tab === "fields" && <EmployeeFieldsTab draft={draft} patch={patch} errors={errors} />}
      <div hidden={tab !== "test"}>
        <TestPanel
          group={group} draft={draft} clean={clean} reference={reference} valid={validation.valid}
          onGoToLine={(index) => {
            setTab("lines");
            setLineEdit({ index });
          }}
        />
      </div>
      {tab === "history" && <HistoryTab group={group} onRestore={onRestore} />}
    </>
  );
};

export default EditorTabs;
