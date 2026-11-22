// Settings > Payroll > Salary Components: earnings, deductions and reimbursements.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Layers, Pencil, Trash2 } from "lucide-react";
import { payrollApiService } from "../../../services/payrollApiService";
import { Alert, Button, Card, DataTable, IconButton, Page, PageHeader, SearchInput, SegmentedControl, Toolbar, useToast } from "../../../ui";
import useConfirm from "../../Shared/useConfirm";
import AddComponentMenu from "./SalaryComponents/AddComponentMenu";
import SalaryComponentForm from "./SalaryComponents/SalaryComponentForm";
import componentColumns from "./SalaryComponents/componentColumns";

const FILTER_OPTIONS = [
  { value: "All", label: "All types" },
  { value: "Earning", label: "Earnings" },
  { value: "Deduction", label: "Deductions" },
  { value: "Reimbursement", label: "Reimbursements" },
];

const SalaryComponentsPage = () => {
  const toast = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const [components, setComponents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentComponent, setCurrentComponent] = useState(null);
  const [modalMode, setModalMode] = useState("add");
  const [componentTypeToAdd, setComponentTypeToAdd] = useState("Earning");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("All");
  const [saving, setSaving] = useState(false);

  const existingCodes = useMemo(() => components.map((c) => ({ id: c.id, code: c.code })), [components]);

  const fetchComponents = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setComponents(await payrollApiService.getSalaryComponents());
    } catch (err) {
      console.error("Failed fetch:", err);
      setError(err.message || "Could not fetch components.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchComponents();
  }, [fetchComponents]);

  const filteredComponents = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return components.filter(
      (comp) =>
        (filterType === "All" || comp.componentType === filterType) &&
        (searchTerm === "" || comp.name.toLowerCase().includes(term) || comp.code.toLowerCase().includes(term))
    );
  }, [components, searchTerm, filterType]);

  const handleOpenAddModal = (type) => {
    setCurrentComponent(null);
    setComponentTypeToAdd(type);
    setModalMode("add");
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (component) => {
    setCurrentComponent(component);
    setModalMode("edit");
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setCurrentComponent(null);
  };

  const handleSaveComponent = async (componentData) => {
    setSaving(true);
    try {
      if (modalMode === "add") await payrollApiService.addSalaryComponent(componentData);
      else await payrollApiService.updateSalaryComponent(componentData);
      handleCloseModal();
      toast.success(`${componentData.name} was ${modalMode === "add" ? "added" : "updated"}.`);
      await fetchComponents();
    } catch (err) {
      console.error(`Failed to ${modalMode} component:`, err);
      toast.error(`Could not ${modalMode} component. ${err.message || ""}`, "Could not save component");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteComponent = async (comp) => {
    if (comp.code === "BASIC") {
      toast.warning("The 'BASIC' salary component is essential and cannot be deleted.");
      return;
    }
    const ok = await confirm({
      title: "Delete salary component?",
      message: `Are you sure you want to delete the component "${comp.name || comp.id}"? This action cannot be undone.`,
      confirmLabel: "Delete component",
      danger: true,
    });
    if (!ok) return;
    setIsLoading(true);
    setError(null);
    try {
      await payrollApiService.deleteSalaryComponent(comp.id);
      toast.success(`${comp.name} was deleted.`);
      await fetchComponents();
    } catch (err) {
      console.error("Failed delete:", err);
      toast.error(err.message || "Could not delete component.", "Delete failed");
      setIsLoading(false);
    }
  };

  const emptyState =
    components.length === 0
      ? {
          icon: Layers,
          title: "No salary components yet",
          text: "Add the earnings, deductions and reimbursements used in payroll.",
          action: <AddComponentMenu size="sm" onAdd={handleOpenAddModal} />,
        }
      : { icon: Layers, title: "No components match", text: "Try a different search or type filter." };

  return (
    <Page>
      <PageHeader
        title="Salary components"
        subtitle="Earnings, deductions and reimbursements used to calculate pay."
        actions={<AddComponentMenu onAdd={handleOpenAddModal} />}
      />

      {error && !isLoading && (
        <Alert tone="danger" title="Could not load salary components" action={<Button size="sm" onClick={fetchComponents}>Retry</Button>}>
          {error}
        </Alert>
      )}

      {!(error && !isLoading) && (
        <Card padding="none">
          <Toolbar inset>
            <SearchInput value={searchTerm} onChange={setSearchTerm} placeholder="Search by name or code" />
            <SegmentedControl size="sm" ariaLabel="Component type" options={FILTER_OPTIONS} value={filterType} onChange={setFilterType} />
          </Toolbar>
          <DataTable
            columns={componentColumns}
            rows={filteredComponents}
            loading={isLoading}
            caption="Salary components"
            onRowClick={handleOpenEditModal}
            rowActions={(comp) => (
              <>
                <IconButton icon={Pencil} label={`Edit ${comp.name}`} size="sm" onClick={() => handleOpenEditModal(comp)} />
                <IconButton
                  icon={Trash2}
                  label={comp.code === "BASIC" ? "BASIC cannot be deleted" : `Delete ${comp.name}`}
                  size="sm"
                  disabled={comp.code === "BASIC"}
                  onClick={() => handleDeleteComponent(comp)}
                />
              </>
            )}
            emptyState={emptyState}
          />
        </Card>
      )}

      {isModalOpen && (
        <SalaryComponentForm
          initialData={currentComponent}
          componentTypeToAdd={modalMode === "add" ? componentTypeToAdd : null}
          onSave={handleSaveComponent}
          onCancel={handleCloseModal}
          mode={modalMode}
          existingCodes={existingCodes}
          saving={saving}
        />
      )}
      {confirmDialog}
    </Page>
  );
};

export default SalaryComponentsPage;
