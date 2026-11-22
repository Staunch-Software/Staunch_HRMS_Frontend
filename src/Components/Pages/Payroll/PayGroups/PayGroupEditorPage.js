// Pay group builder: /app/settings/payroll/pay-groups/:id
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { Alert, Button, Page, Skeleton, useToast } from "../../../../ui";
import { payGroupApiService } from "../../../../services/payGroupApiService";
import { cleanDefinition, toDraft } from "./definitionUtils";
import useDefinitionValidation from "./useDefinitionValidation";
import EditorHeader from "./EditorHeader";
import EditorTabs from "./EditorTabs";
import ReferenceDrawer from "./ReferenceDrawer";
import SaveModal from "./SaveModal";
import ValidationSummary from "./ValidationSummary";

const snapshot = (draft, meta) => JSON.stringify({ draft, meta });

const PayGroupEditorPage = () => {
  const { id } = useParams();
  const toast = useToast();
  const [group, setGroup] = useState(null);
  const [reference, setReference] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [draft, setDraft] = useState(null);
  const [meta, setMeta] = useState({ name: "", description: "" });
  const [baseline, setBaseline] = useState("");
  const [tab, setTab] = useState("overview");
  const [lineEdit, setLineEdit] = useState(null); // { index } | { index: null, kind }
  const [refOpen, setRefOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [conflict, setConflict] = useState("");

  const adopt = useCallback((g) => {
    const d = toDraft(g.definition);
    const m = { name: g.name, description: g.description || "" };
    setGroup(g);
    setDraft(d);
    setMeta(m);
    setBaseline(snapshot(d, m));
    setConflict("");
  }, []);

  const load = useCallback(async () => {
    setLoadError("");
    try {
      const [g, ref] = await Promise.all([
        payGroupApiService.getPayGroup(id),
        payGroupApiService.getFormulaReference().catch(() => null),
      ]);
      setReference(ref);
      adopt(g);
    } catch (err) {
      setLoadError(err.message || "Could not load the pay group.");
    }
  }, [id, adopt]);

  useEffect(() => {
    load();
  }, [load]);

  const clean = useMemo(() => (draft ? cleanDefinition(draft) : null), [draft]);
  const validation = useDefinitionValidation(clean, Boolean(clean));
  const dirty = Boolean(draft) && snapshot(draft, meta) !== baseline;

  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const patch = useCallback((changes) => setDraft((d) => ({ ...d, ...changes })), []);

  const save = async (note) => {
    if (!meta.name.trim()) {
      toast.error("Give the pay group a name.", "Cannot save");
      setTab("overview");
      return;
    }
    setSaving(true);
    try {
      const saved = await payGroupApiService.updatePayGroup(group.id, {
        name: meta.name.trim(), description: meta.description.trim() || null, definition: clean,
        note: note || null, expectedVersion: group.version,
      });
      adopt(saved);
      setSaveOpen(false);
      toast.success(`Saved as version ${saved.version}.`, saved.name);
    } catch (err) {
      setSaveOpen(false);
      if (err.status === 409) setConflict(err.message);
      else if (err.detail?.errors) {
        validation.setFromServer(err.detail.errors, err.detail.warnings);
        toast.error("Fix the highlighted errors and save again.", "The definition has errors");
      } else toast.error(err.message, "Could not save");
    } finally {
      setSaving(false);
    }
  };

  const goToIssue = (target, index) => {
    setTab(target);
    if (target === "lines" && index !== null && index !== undefined) setLineEdit({ index });
  };

  if (loadError) {
    return (
      <Page>
        <Alert tone="danger" title="The pay group could not be loaded" action={<Button size="sm" onClick={load}>Retry</Button>}>
          {loadError}
        </Alert>
      </Page>
    );
  }
  if (!draft) {
    return (
      <Page>
        <Skeleton variant="rect" height={72} />
        <Skeleton variant="rect" height={320} />
      </Page>
    );
  }

  return (
    <Page>
      <EditorHeader
        group={group} name={meta.name} dirty={dirty} validation={validation} saving={saving}
        onReference={() => setRefOpen(true)} onTest={() => setTab("test")} onSave={() => setSaveOpen(true)}
      />
      {conflict && (
        <Alert tone="warning" title="Someone else saved this pay group" action={<Button size="sm" onClick={load}>Reload</Button>}>
          {conflict}. Reloading discards your unsaved changes; copy anything you need first.
        </Alert>
      )}
      {group.calcModel !== "FORMULA" && (
        <Alert tone="info">This group still uses the legacy calculation ({group.calcModel}). Saving stores a formula definition.</Alert>
      )}
      <ValidationSummary validation={validation} draft={draft} onGo={goToIssue} />
      <EditorTabs
        tab={tab} setTab={setTab} group={group} draft={draft} clean={clean} meta={meta} setMeta={setMeta}
        patch={patch} reference={reference} validation={validation} lineEdit={lineEdit} setLineEdit={setLineEdit}
        onRestore={(definition, version) => {
          setDraft(toDraft(definition));
          setTab("lines");
          toast.info(`Version ${version} loaded into the editor. Save to make it the current version.`);
        }}
      />
      <ReferenceDrawer open={refOpen} onClose={() => setRefOpen(false)} reference={reference} draft={draft} />
      <SaveModal open={saveOpen} onClose={() => setSaveOpen(false)} onSave={save} saving={saving} group={group} validation={validation} />
    </Page>
  );
};

export default PayGroupEditorPage;
