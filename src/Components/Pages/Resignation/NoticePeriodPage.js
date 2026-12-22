// Notice Period Management and Last Working Day Verification: approved exits with inline editing.
import React, { useCallback, useMemo, useState } from "react";
import { Check, Pencil, UserMinus, X } from "lucide-react";
import { Alert, Badge, Button, Card, DataTable, DateInput, IconButton, NumberInput, formatDate, useToast } from "../../../ui";
import useLoader from "../../Resignation/useLoader";
import { detailPath, employeeColumn } from "./resignationShared";
import { resignationApiService } from "../../../services/resignationApiService";

const MODES = {
  notice: {
    title: "Notice period management",
    subtitle: "Approved exits. Edit the notice period and when it starts; the notice end date follows.",
  },
  lwd: {
    title: "Last working day verification",
    subtitle: "Compare the employee's proposed last working day with the notice end date and confirm the final date.",
  },
};

const daysBetween = (from, to) => Math.round((new Date(`${to}T00:00:00`) - new Date(`${from}T00:00:00`)) / 86400000);

const NoticePeriodPage = ({ mode }) => {
  const config = MODES[mode];
  const toast = useToast();
  const load = useCallback(() => resignationApiService.hr.list("approved"), []);
  const { data, loading, error, reload, setData } = useLoader(load, "Could not load the approved resignations.");
  const rows = useMemo(() => (data || []).filter((r) => r.status === "HR_APPROVED"), [data]);

  const [edit, setEdit] = useState(null);
  const [saving, setSaving] = useState(false);
  const [rowError, setRowError] = useState("");

  const startEdit = (r) => {
    setRowError("");
    setEdit({
      id: r.id,
      notice_period_days: r.notice_period_days ?? "",
      notice_start_date: r.notice_start_date || "",
      confirmed_last_working_day: r.confirmed_last_working_day || r.proposed_last_working_day || "",
    });
  };
  const set = (name) => (e) => setEdit((cur) => ({ ...cur, [name]: e.target.value }));

  const save = async () => {
    const body = {};
    if (mode === "notice") {
      const days = Number(edit.notice_period_days);
      if (edit.notice_period_days === "" || !Number.isInteger(days) || days < 0 || days > 365) {
        setRowError("Notice period must be a whole number of days between 0 and 365.");
        return;
      }
      body.notice_period_days = days;
      if (edit.notice_start_date) body.notice_start_date = edit.notice_start_date;
    } else {
      if (!edit.confirmed_last_working_day) {
        setRowError("Enter the confirmed last working day.");
        return;
      }
      body.confirmed_last_working_day = edit.confirmed_last_working_day;
    }
    setSaving(true);
    setRowError("");
    try {
      const updated = await resignationApiService.hr.updateExitDetails(edit.id, body);
      setData((data || []).map((r) => (r.id === updated.id ? { ...r, ...updated } : r)));
      toast.success(`Updated ${updated.employee.name}.`);
      setEdit(null);
    } catch (err) {
      setRowError(err.message || "Could not save the changes.");
    } finally {
      setSaving(false);
    }
  };

  const isEditing = (r) => edit?.id === r.id;

  const noticeColumns = [
    { key: "resignation_date", header: "Resigned on", render: (r) => formatDate(r.resignation_date) },
    { key: "notice_period_days", header: "Notice (days)", align: "right", minWidth: 120,
      render: (r) => isEditing(r)
        ? <NumberInput size="sm" min={0} max={365} aria-label="Notice period in days" value={edit.notice_period_days} onChange={set("notice_period_days")} />
        : r.notice_period_days ?? "-" },
    { key: "notice_start_date", header: "Notice starts", minWidth: 150,
      render: (r) => isEditing(r)
        ? <DateInput size="sm" aria-label="Notice start date" value={edit.notice_start_date} onChange={set("notice_start_date")} />
        : formatDate(r.notice_start_date) },
    { key: "notice_end_date", header: "Notice ends", render: (r) => formatDate(r.notice_end_date) },
    { key: "confirmed_last_working_day", header: "Confirmed last day", render: (r) => formatDate(r.confirmed_last_working_day) },
  ];

  const lwdColumns = [
    { key: "proposed_last_working_day", header: "Proposed last day", render: (r) => formatDate(r.proposed_last_working_day) },
    { key: "notice_end_date", header: "Notice ends", render: (r) => formatDate(r.notice_end_date) },
    { key: "confirmed_last_working_day", header: "Confirmed last day", minWidth: 160,
      render: (r) => isEditing(r)
        ? <DateInput size="sm" aria-label="Confirmed last working day" value={edit.confirmed_last_working_day} onChange={set("confirmed_last_working_day")} />
        : formatDate(r.confirmed_last_working_day) },
    { key: "check", header: "Check", minWidth: 190,
      render: (r) => {
        if (!r.confirmed_last_working_day) return <Badge tone="warning" size="sm">Not confirmed</Badge>;
        if (!r.notice_end_date) return <Badge tone="success" size="sm">Confirmed</Badge>;
        const diff = daysBetween(r.notice_end_date, r.confirmed_last_working_day);
        if (diff === 0) return <Badge tone="success" size="sm">Matches notice end</Badge>;
        return (
          <Badge tone={diff < 0 ? "warning" : "info"} size="sm">
            {Math.abs(diff)} day{Math.abs(diff) === 1 ? "" : "s"} {diff < 0 ? "before" : "after"} notice end
          </Badge>
        );
      } },
  ];

  const columns = [employeeColumn, { key: "request_no", header: "Request no." }, ...(mode === "notice" ? noticeColumns : lwdColumns)];

  return (
    <>
      {error && <Alert tone="danger" action={<Button size="sm" onClick={reload}>Retry</Button>}>{error}</Alert>}
      {rowError && <Alert tone="danger" onClose={() => setRowError("")}>{rowError}</Alert>}
      <Card padding="none" title={config.title} subtitle={config.subtitle}>
        <DataTable columns={columns} rows={rows} loading={loading} pagination caption={config.title}
          emptyState={{ icon: UserMinus, title: "No exits in progress", text: "Resignations approved by HR appear here until the exit is completed." }}
          rowActions={(r) => isEditing(r) ? (
            <>
              <IconButton icon={Check} label="Save" size="sm" variant="primary" onClick={save} disabled={saving} />
              <IconButton icon={X} label="Cancel" size="sm" onClick={() => setEdit(null)} disabled={saving} />
            </>
          ) : (
            <>
              <IconButton icon={Pencil} label="Edit" size="sm" onClick={() => startEdit(r)} disabled={saving || Boolean(edit)} />
              <Button size="sm" variant="ghost" to={detailPath(r.id, "notice")}>Open</Button>
            </>
          )} />
      </Card>
    </>
  );
};

export default NoticePeriodPage;
