// Work locations: list, add and edit (/work-locations API).
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { MapPin, Pencil, Plus } from "lucide-react";
import { Alert, Button, Card, DataTable, IconButton, SearchInput, StatusPill, Toolbar, useToast } from "../../../ui";
import { apiGet, apiPostJson, apiPutJson } from "../../../services/apiClient";
import LocationFormModal from "./LocationFormModal";
import styles from "./Organisation.module.css";

const EMPTY = { name: "", state_code: "", status: "Active" };

const COLUMNS = [
  { key: "name", header: "Name", sortable: true, render: (row) => <span className={styles.name}>{row.name}</span> },
  {
    key: "state_code",
    header: "State",
    sortable: true,
    render: (row) => (row.state_code ? <span className={styles.code}>{row.state_code}</span> : <span className={styles.muted}>Not set</span>),
  },
  { key: "status", header: "Status", sortable: true, render: (row) => <StatusPill status={row.status} size="sm" /> },
];

const LocationsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null); // null | { id?, name, state_code, status }
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    apiGet("/work-locations")
      .then((rows) => setLocations(rows || []))
      .catch((err) => setError(err.message || "Could not load locations."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  useEffect(() => {
    if (searchParams.get("add")) {
      setEditing({ ...EMPTY });
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const openAdd = () => {
    setFormError("");
    setEditing({ ...EMPTY });
  };
  const openEdit = (row) => {
    setFormError("");
    setEditing({ id: row.id, name: row.name, state_code: row.state_code || "", status: row.status || "Active" });
  };

  const save = async (e) => {
    e.preventDefault();
    const payload = {
      name: editing.name.trim(),
      state_code: editing.state_code.trim().toUpperCase(),
      status: editing.status,
    };
    if (!payload.name) return setFormError("Enter the location name.");
    if (!payload.state_code) return setFormError("Enter the state code (used for Professional Tax).");
    setSaving(true);
    setFormError("");
    try {
      if (editing.id) await apiPutJson(`/work-locations/${editing.id}`, payload);
      else await apiPostJson("/work-locations", payload);
      toast.success(`${payload.name} saved.`);
      setEditing(null);
      load();
    } catch (err) {
      setFormError(err.message || "Could not save the location.");
    } finally {
      setSaving(false);
    }
  };

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return locations;
    return locations.filter((row) => [row.name, row.state_code].some((v) => v && v.toLowerCase().includes(term)));
  }, [locations, search]);

  return (
    <>
      {error && <Alert tone="danger" title="Locations could not be loaded">{error}</Alert>}
      <Card
        padding="none"
        title="Locations"
        subtitle="Work locations employees are assigned to. The state code drives Professional Tax."
        actions={<Button variant="primary" iconLeft={Plus} onClick={openAdd}>Add location</Button>}
      >
        <Toolbar inset>
          <SearchInput value={search} onChange={setSearch} placeholder="Search locations" />
        </Toolbar>
        <DataTable
          columns={COLUMNS}
          rows={visible}
          loading={loading}
          pagination
          defaultSort={{ key: "name", direction: "asc" }}
          rowActions={(row) => <IconButton icon={Pencil} label={`Edit ${row.name}`} size="sm" onClick={() => openEdit(row)} />}
          emptyState={{
            icon: MapPin,
            title: search.trim() ? "No locations match" : "No locations yet",
            text: search.trim() ? "Try a different search." : "Add the sites and offices employees work from.",
          }}
          caption="Work locations"
        />
      </Card>
      <LocationFormModal
        editing={editing}
        setEditing={setEditing}
        formError={formError}
        saving={saving}
        onSave={save}
        onClose={() => setEditing(null)}
      />
    </>
  );
};

export default LocationsPage;
