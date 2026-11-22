// Attendance / Mobile punches: HR review of app punches. Approve copies the
// punch into the attendance log; reject keeps it only as an audit record.
import React, { useCallback, useEffect, useState } from "react";
import { Check, MapPin, Smartphone, X } from "lucide-react";
import {
  Alert, Badge, Button, Card, DataTable, FormField, IconButton, Modal, SearchInput, SegmentedControl, StatusPill,
  Textarea, Toolbar, formatDate, formatTime, useToast,
} from "../../../ui";
import { mobileAttendanceApiService as api } from "../../../services/mobileAttendanceApiService";

const FLAG_LABELS = {
  MOCK_LOCATION: "Mock location",
  CLOCK_SUSPECT: "Clock suspect",
  POOR_ACCURACY: "Poor GPS",
  TOO_OLD: "Uploaded late",
  LOCKED_MONTH: "Month sent to payroll",
  LOCATION_CONFLICT: "Wi-Fi / GPS mismatch",
  BROWSER: "Browser",
  OUTSIDE_RADIUS: "Outside radius",
  NO_LOCATION: "No location",
  NO_OFFICE: "No office",
};

const STATUS_OPTIONS = [
  { value: "FLAGGED", label: "To review" },
  { value: "REJECTED", label: "Rejected" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "", label: "All" },
];

const ReviewModal = ({ review, onClose, onDone }) => {
  const toast = useToast();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const approving = review.action === "approve";
  const p = review.punch;

  const submit = async () => {
    setBusy(true);
    try {
      await (approving ? api.approve(p.id, note) : api.reject(p.id, note));
      toast.success(approving ? "Punch approved and added to attendance." : "Punch rejected.");
      onDone();
    } catch (err) {
      toast.error(err.message || "The request failed.", approving ? "Not approved" : "Not rejected");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      size="sm"
      onClose={onClose}
      title={approving ? "Approve punch?" : "Reject punch?"}
      subtitle={`${p.employee_name || p.employee_code} · ${p.punch_type === "IN" ? "Check in" : "Check out"} ${formatDate(p.punch_time)} ${formatTime(p.punch_time)}`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant={approving ? "primary" : "danger"} loading={busy} onClick={submit}>
            {approving ? "Approve" : "Reject"}
          </Button>
        </>
      }
    >
      {approving && p.flags?.includes("LOCKED_MONTH") && (
        <Alert tone="warning" title="Month already sent to payroll">Re-process and re-send the month after approving.</Alert>
      )}
      <FormField label="Note" optional>
        <Textarea data-autofocus value={note} onChange={(e) => setNote(e.target.value)} rows={3} />
      </FormField>
    </Modal>
  );
};

const MobilePunchesContent = () => {
  const [status, setStatus] = useState("FLAGGED");
  const [rows, setRows] = useState([]);
  const [counts, setCounts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [review, setReview] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    api.counts().then(setCounts).catch(() => {});
    return api
      .listPunches({ status })
      .then((data) => {
        setRows(data);
        setError("");
      })
      .catch((err) => setError(err.message || "Could not load mobile punches."))
      .finally(() => setLoading(false));
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  const term = search.trim().toLowerCase();
  const visible = term
    ? rows.filter((r) => [r.employee_name, r.employee_code, r.department, r.office_name].some((v) => v && v.toLowerCase().includes(term)))
    : rows;

  const options = STATUS_OPTIONS.map((o) =>
    o.value === "FLAGGED" && counts?.flagged ? { ...o, label: `To review (${counts.flagged})` } : o
  );

  const columns = [
    {
      key: "employee_name",
      header: "Employee",
      sortable: true,
      render: (p) => (
        <div style={{ display: "flex", flexDirection: "column" }}>
          <strong>{p.employee_name || p.employee_code}</strong>
          <span style={{ fontSize: "var(--fs-xs)", color: "var(--text-2)" }}>{p.employee_code}{p.department ? ` · ${p.department}` : ""}</span>
        </div>
      ),
    },
    {
      key: "punch_time",
      header: "Punch",
      sortable: true,
      render: (p) => (
        <div style={{ display: "flex", flexDirection: "column", whiteSpace: "nowrap" }}>
          <span>{p.punch_type === "IN" ? "In" : "Out"} {formatTime(p.punch_time)}</span>
          <span style={{ fontSize: "var(--fs-xs)", color: "var(--text-2)" }}>{formatDate(p.punch_time)}</span>
        </div>
      ),
    },
    {
      key: "office_name",
      header: "Where",
      render: (p) => (
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span>{p.office_name || "-"}</span>
          <span style={{ fontSize: "var(--fs-xs)", color: "var(--text-2)", whiteSpace: "nowrap" }}>
            {p.wifi_match ? "Office Wi-Fi" : p.distance_m != null ? `${Math.round(p.distance_m)} m away` : ""}
            {p.accuracy_m != null ? ` · ±${Math.round(p.accuracy_m)} m` : ""}
          </span>
        </div>
      ),
    },
    {
      key: "flags",
      header: "Flags",
      render: (p) => (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 4, maxWidth: 260 }} title={p.reason || ""}>
          {(p.flags || []).map((f) => (
            <Badge key={f} size="sm" tone={f === "MOCK_LOCATION" || f === "OUTSIDE_RADIUS" ? "danger" : "warning"}>
              {FLAG_LABELS[f] || f}
            </Badge>
          ))}
          {p.captured_offline && <Badge size="sm" tone="neutral">Offline</Badge>}
          {!p.flags?.length && !p.captured_offline && "-"}
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (p) => (
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <StatusPill status={p.status} size="sm" />
          {p.reviewed_by && (
            <span style={{ fontSize: "var(--fs-xs)", color: "var(--text-2)" }} title={p.review_note || ""}>by {p.reviewed_by}</span>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      {error && <Alert tone="danger" title="Mobile punches could not be loaded" action={<Button size="sm" onClick={load}>Retry</Button>}>{error}</Alert>}
      <Card padding="none">
        <Toolbar inset actions={<SegmentedControl size="sm" ariaLabel="Status" value={status} onChange={setStatus} options={options} />}>
          <SearchInput value={search} onChange={setSearch} placeholder="Search employee or office" />
        </Toolbar>
        <DataTable
          columns={columns}
          rows={visible}
          loading={loading}
          pagination={{ pageSize: 25, pageSizeOptions: [25, 50, 100] }}
          rowActions={(p) => (
            <>
              {p.latitude != null && (
                <IconButton
                  icon={MapPin}
                  label="Open in Google Maps"
                  size="sm"
                  onClick={() => window.open(`https://www.google.com/maps?q=${p.latitude},${p.longitude}`, "_blank", "noopener")}
                />
              )}
              {p.status !== "ACCEPTED" && (
                <IconButton icon={Check} label="Approve" size="sm" onClick={() => setReview({ action: "approve", punch: p })} />
              )}
              {!(p.status === "REJECTED" && p.review_action === "REJECTED") && (
                <IconButton icon={X} label="Reject" size="sm" variant="ghost" onClick={() => setReview({ action: "reject", punch: p })} />
              )}
            </>
          )}
          emptyState={{
            icon: Smartphone,
            title: status === "FLAGGED" ? "Nothing to review" : "No mobile punches",
            text: "Punches from the Staunch HRMS app that need a check appear here.",
          }}
          caption="Mobile punches"
        />
      </Card>
      {review && (
        <ReviewModal
          review={review}
          onClose={() => setReview(null)}
          onDone={() => {
            setReview(null);
            load();
          }}
        />
      )}
    </>
  );
};

export default MobilePunchesContent;
