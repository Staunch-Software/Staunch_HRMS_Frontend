// Test calculator: runs POST /pay-groups/{id}/test with the current (unsaved) definition.
import React, { useMemo, useState } from "react";
import { Play } from "lucide-react";
import { Alert, Button, Card } from "../../../../ui";
import { payGroupApiService } from "../../../../services/payGroupApiService";
import { profileFieldsUsed, skillLevelsUsed } from "./definitionUtils";
import { buildTestRequest, thisMonth } from "./testCalculator";
import TestInputsForm from "./TestInputsForm";
import TestResults from "./TestResults";
import styles from "./PayGroups.module.css";

const TestPanel = ({ group, draft, clean, reference, valid, onGoToLine }) => {
  const [form, setForm] = useState({
    employeeId: "", month: thisMonth(), profile: {}, extra: {}, inputs: {}, adHoc: [], useEmployeeInputs: true, includeTds: true,
  });
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [requestError, setRequestError] = useState("");

  const profileFields = useMemo(() => profileFieldsUsed(draft), [draft]);
  const skillLevels = useMemo(() => skillLevelsUsed(draft), [draft]);
  const fields = draft.employee_fields.filter((f) => f.code);
  const definitionText = JSON.stringify(clean);
  const [testedText, setTestedText] = useState("");
  const stale = Boolean(result) && testedText !== definitionText;

  const update = (changes) => setForm((prev) => ({ ...prev, ...changes }));

  const run = async () => {
    setRunning(true);
    setRequestError("");
    try {
      const body = buildTestRequest({ ...form, definition: clean, fields });
      setResult(await payGroupApiService.testPayGroup(group.id, body));
      setTestedText(definitionText);
    } catch (err) {
      setRequestError(err.message || "The test could not be run.");
      setResult(null);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className={styles.testLayout}>
      <Card
        title="Test inputs"
        subtitle="Pick an employee and/or type values. The calculation uses your unsaved changes and saves nothing."
        footer={
          <Button variant="primary" iconLeft={Play} loading={running} onClick={run} fullWidth>
            {result ? "Calculate again" : "Calculate"}
          </Button>
        }
      >
        <TestInputsForm
          form={form} update={update} profileFields={profileFields} skillLevels={skillLevels} fields={fields} reference={reference}
        />
      </Card>
      <div className={styles.stack}>
        {!valid && (
          <Alert tone="warning">The definition has errors. Fix them before testing; the calculator refuses invalid definitions.</Alert>
        )}
        {requestError && <Alert tone="danger" title="The test could not be run">{requestError}</Alert>}
        {stale && result && <Alert tone="info">The definition changed since this result. Calculate again to refresh it.</Alert>}
        <TestResults result={result} running={running} draft={draft} onGoToLine={onGoToLine} />
      </div>
    </div>
  );
};

export default TestPanel;
