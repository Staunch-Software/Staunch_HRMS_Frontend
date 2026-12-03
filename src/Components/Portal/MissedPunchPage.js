import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Fingerprint, Send, X } from "lucide-react";
import styles from "./Portal.module.css";
import cards from "./PortalCards.module.css";
import PageHeader, { Grid, Page } from "../../ui/PageHeader";
import Card from "../../ui/Card";
import Alert from "../../ui/Alert";
import Button from "../../ui/Button";
import FormField from "../../ui/FormField";
import Select from "../../ui/Select";
import DateInput from "../../ui/DateInput";
import TimeInput from "../../ui/TimeInput";
import Textarea from "../../ui/Textarea";
import DataTable from "../../ui/DataTable";
import { useToast } from "../../ui/Toast";
import { formatDate, todayIso } from "../../services/leaveApiService";
import { appliedLabel, describePunchTimes, regularizationApiService } from "../../services/regularizationApiService";
import { RequestStatusCell, isPending } from "./PortalLeaveShared";

const EMPTY = { punch_in: "", punch_out: "", reason_code: "", reason: "" };
const timeOf = (iso) => (iso ? String(iso).slice(11, 16) : "");

const MissedPunchPage = () => {
  const toast = useToast();
  const [params] = useSearchParams();
  const [rules, setRules] = useState(null);
  const [date, setDate] = useState(params.get("date") || todayIso());
  const [form, setForm] = useState(EMPTY);
  const [recorded, setRecorded] = useState(null);
  const [rows, setRows] = useState([]);
  const [loadingRows, setLoadingRows] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const loadRows = useCallback(() => {
    setLoadingRows(true);
    return regularizationApiService.me
      .list()
      .then((data) => setRows(data || []))
      .catch(() => setRows([]))
      .finally(() => setLoadingRows(false));
  }, []);

  useEffect(() => {
    regularizationApiService.me
      .rules()
      .then(setRules)
      .catch((err) => setError(err.message || "Could not load the missed-punch rules."));
    loadRows();
  }, [loadRows]);

  useEffect(() => {
    setRecorded(null);
    if (!date) return undefined;
    let alive = true;
    regularizationApiService.me
      .day(date)
      .then((data) => alive && setRecorded(data))
      .catch(() => alive && setRecorded(null));
    return () => {
      alive = false;
    };
  }, [date]);

  const update = (key) => (value) => setForm((f) => ({ ...f, [key]: value ?? "" }));
  const hasIn = Boolean(recorded?.punch_in);
  const hasOut = Boolean(recorded?.punch_out);
  const statusSet = Boolean(recorded?.status_code);
  const nothingMissing = (hasIn && hasOut) || statusSet;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!date) return setError("Choose the date.");
    if (!form.punch_in && !form.punch_out) return setError("Give the missing IN time, OUT time or both.");
    if (form.punch_in && form.punch_out && form.punch_out <= form.punch_in) return setError("The OUT time must be after the IN time.");
    if (!form.reason_code) return setError("Choose a reason.");
    if (form.reason_code === "OTHER" && !form.reason.trim()) return setError("Describe the reason.");
    setBusy(true);
    try {
      const saved = await regularizationApiService.me.apply({
        date,
        punch_in: form.punch_in || null,
        punch_out: form.punch_out || null,
        reason_code: form.reason_code,
        reason: form.reason.trim() || null,
      });
      toast.success(`Missed punch for ${formatDate(saved.date)} submitted; it is now ${saved.step.toLowerCase()}.`);
      setForm(EMPTY);
      loadRows();
      regularizationApiService.me.rules().then(setRules).catch(() => {});
    } catch (err) {
      setError(err.message || "Could not submit the request.");
    } finally {
      setBusy(false);
    }
  };

  const cancel = async (row) => {
    try {
      await regularizationApiService.me.cancel(row.id);
      toast.success(`Missed-punch request for ${formatDate(row.date)} withdrawn.`);
      loadRows();
    } catch (err) {
      toast.error(err.message, "Could not withdraw");
    }
  };

  const reasonOptions = (rules?.reasons || []).map((r) => ({ value: r.code, label: r.label }));
  const columns = [
    { key: "date", header: "Date", sortable: true, sortValue: (r) => r.date, render: (r) => formatDate(r.date) },
    { key: "times", header: "Requested", render: (r) => (
      <span className={styles.stack}>
        <span>{describePunchTimes(r)}</span>
        {appliedLabel(r) && <span className={styles.muted}>{appliedLabel(r)}</span>}
      </span>
    ) },
    { key: "reason", header: "Reason", render: (r) => r.reason_label + (r.reason ? `: ${r.reason}` : "") },
    { key: "status", header: "Status", render: (r) => <RequestStatusCell row={r} /> },
  ];

  return (
    <Page>
      <PageHeader subtitle="Ask for a punch the biometric device missed (device not working, power cut, outside duty). Once approved, the time is added to your attendance." />
      {error && <Alert tone="danger">{error}</Alert>}
      <div className={styles.row}>
        <Card title="New missed-punch request">
          <form className={cards.formStack} onSubmit={submit} noValidate>
            <FormField label="Date" required>
              <DateInput min={rules?.earliest_date} max={todayIso()} value={date} onChange={(e) => setDate(e.target.value)} />
            </FormField>
            {recorded && (
              <div className={cards.summary} role="status">
                {statusSet ? (
                  <span>HR has already set this day's attendance ({recorded.status_code}). Contact HR to change it.</span>
                ) : (
                  <span>
                    Recorded now: IN <strong>{timeOf(recorded.punch_in) || "missing"}</strong>, OUT{" "}
                    <strong>{timeOf(recorded.punch_out) || "missing"}</strong>
                  </span>
                )}
              </div>
            )}
            <Grid min={160}>
              <FormField label="Missing IN time" help={hasIn ? "Already recorded" : undefined}>
                <TimeInput value={form.punch_in} disabled={hasIn || statusSet} onChange={(e) => update("punch_in")(e.target.value)} />
              </FormField>
              <FormField label="Missing OUT time" help={hasOut ? "Already recorded" : undefined}>
                <TimeInput value={form.punch_out} disabled={hasOut || statusSet} onChange={(e) => update("punch_out")(e.target.value)} />
              </FormField>
            </Grid>
            <FormField label="Reason" required>
              <Select isSearchable={false} options={reasonOptions} value={form.reason_code} onChange={update("reason_code")}
                placeholder="Choose a reason" />
            </FormField>
            <FormField label="Details" required={form.reason_code === "OTHER"}>
              <Textarea value={form.reason} onChange={(e) => update("reason")(e.target.value)} maxLength={1000} />
            </FormField>
            <div className={cards.formActions}>
              <Button type="submit" variant="primary" iconLeft={Send} loading={busy} disabled={nothingMissing}>
                {busy ? "Submitting..." : "Submit request"}
              </Button>
            </div>
          </form>
        </Card>
        <Card title="How it works">
          <ul className={cards.steps}>
            <li>
              Requests can be made for today and the last {rules?.max_back_days ?? 7} day(s), at most{" "}
              {rules?.monthly_cap ?? 3} a month{rules ? ` (${rules.used_this_month} used this month)` : ""}.
            </li>
            {rules?.auto_approved ? (
              <li>Your request is applied as soon as you submit it; HR is informed.</li>
            ) : (
              <li>
                It goes to{" "}
                {rules?.has_manager
                  ? `your department manager${rules.manager_name ? ` (${rules.manager_name})` : ""}${
                      rules.chain === "MANAGER_ONLY" ? "" : " and then HR"}`
                  : "HR"}{" "}
                for approval.
              </li>
            )}
            <li>Only the missing side is filled: a punch the device has recorded is never replaced.</li>
            <li>Device punches can arrive a day or two late; check My Attendance before asking.</li>
          </ul>
        </Card>
      </div>
      <Card title="My missed-punch requests" padding="none">
        <DataTable
          columns={columns}
          rows={rows}
          loading={loadingRows}
          emptyState={{ icon: Fingerprint, title: "No requests yet", text: "Your missed-punch requests appear here." }}
          rowActions={(row) =>
            isPending(row) && (
              <Button size="sm" variant="ghost" iconLeft={X} onClick={() => cancel(row)}>
                Withdraw
              </Button>
            )
          }
          caption="My missed-punch requests"
        />
      </Card>
    </Page>
  );
};

export default MissedPunchPage;
