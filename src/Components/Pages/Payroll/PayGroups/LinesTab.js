import React from "react";
import { ChevronDown, Plus } from "lucide-react";
import { Button, Card, Dropdown } from "../../../../ui";
import useConfirm from "../../../Shared/useConfirm";
import { KIND_LABELS, LINE_KINDS, blankLine, move, namesUsed } from "./definitionUtils";
import LinesTable from "./LinesTable";
import LineDrawer from "./LineDrawer";
import styles from "./PayGroups.module.css";

const LinesTab = ({ draft, patch, reference, errors, lineEdit, setLineEdit }) => {
  const [confirm, confirmDialog] = useConfirm();
  const lines = draft.lines;
  const setLines = (next) => patch({ lines: next });

  const add = (kind) => {
    setLines([...lines, blankLine(kind, reference?.rounding_defaults)]);
    setLineEdit({ index: lines.length, isNew: true });
  };

  const remove = async (index) => {
    const line = lines[index];
    const code = String(line.code || "").toUpperCase();
    const usedBy = code
      ? lines.filter((ln, i) => i !== index && namesUsed({ lines: [ln] }).has(code)).map((ln) => ln.code)
      : [];
    const ok = await confirm({
      title: `Delete line ${line.name || line.code || index + 1}?`,
      message: usedBy.length
        ? `${usedBy.join(", ")} use${usedBy.length === 1 ? "s" : ""} ${code}; those formulas will show an error until you change them.`
        : "The line is removed from the draft. Nothing changes for employees until you save.",
      confirmLabel: "Delete line",
      danger: true,
    });
    if (ok) setLines(lines.filter((_, i) => i !== index));
  };

  const closeDrawer = () => {
    const edit = lineEdit;
    setLineEdit(null);
    const line = edit && lines[edit.index];
    if (edit?.isNew && line && !line.code && !line.name && !line.formula) {
      setLines(lines.filter((_, i) => i !== edit.index));
    }
  };

  const addMenu = (
    <Dropdown
      trigger={<Button variant="primary" size="sm" iconLeft={Plus} iconRight={ChevronDown}>Add line</Button>}
      items={LINE_KINDS.map((kind) => ({ label: KIND_LABELS[kind], onClick: () => add(kind) }))}
    />
  );

  return (
    <div className={styles.tabBody}>
      <Card
        padding="none"
        title="Lines"
        subtitle="Calculated top to bottom: a formula can use built-in variables, rates, tables, employee fields and any line above it."
        actions={addMenu}
      >
        <LinesTable
          lines={lines}
          errors={errors}
          onEdit={(index) => setLineEdit({ index })}
          onMove={(index, delta) => setLines(move(lines, index, delta))}
          onRemove={remove}
          onAdd={() => add("EARNING")}
        />
      </Card>
      <LineDrawer
        open={Boolean(lineEdit) && Boolean(lines[lineEdit?.index])}
        index={lineEdit?.index}
        draft={draft}
        reference={reference}
        errors={errors}
        onChange={(line) => setLines(lines.map((ln, i) => (i === lineEdit.index ? line : ln)))}
        onClose={closeDrawer}
      />
      {confirmDialog}
    </div>
  );
};

export default LinesTab;
