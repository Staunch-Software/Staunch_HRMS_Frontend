import React, { useCallback, useEffect, useState } from "react";
import Alert from "../../ui/Alert";
import Button from "../../ui/Button";
import Card from "../../ui/Card";
import FormField from "../../ui/FormField";
import Textarea from "../../ui/Textarea";
import { appointmentLetterApi, previewBlobUrl } from "../../services/appointmentLetterApi";

const AppointmentApprovalCard = () => {
  const [rows, setRows] = useState([]);
  const [review, setReview] = useState(null);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setRows(await appointmentLetterApi.pending());
      setError("");
    } catch (err) {
      setError(err.message || "Could not load Appointment Letters.");
    }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => () => { if (review?.url) URL.revokeObjectURL(review.url); }, [review]);

  const open = async (row) => {
    setBusy(true);
    setError("");
    try {
      const result = await appointmentLetterApi.review(row.id);
      setReview({ id: row.id, token: result.preview_token, url: previewBlobUrl(result.pdf_base64) });
      setComment("");
    } catch (err) {
      setError(err.message || "Could not open the submitted PDF.");
    } finally { setBusy(false); }
  };
  const decide = async (approve) => {
    setBusy(true);
    setError("");
    try {
      await appointmentLetterApi.decideManager(review.id, {
        approve, comment, preview_token: review.token,
      });
      setReview(null);
      await load();
    } catch (err) {
      setError(err.message || "The decision could not be saved.");
    } finally { setBusy(false); }
  };

  if (rows.length === 0 && !review && !error) return null;

  return (
    <Card title="Appointment Letters" subtitle={`${rows.length} waiting for you`}>
      {error && <Alert tone="danger">{error}</Alert>}
      {rows.length === 0 && !review && <p>No Appointment Letters waiting for you.</p>}
      {rows.map((row) => (
        <div key={row.id}>
          <strong>{row.employee?.name}</strong> ({row.employee?.employee_code}) — {row.employee?.designation || "Designation not provided"}
          {" "}— {row.employee?.department || "Department not provided"} — Joining: {row.employee?.joining_date || "Not provided"}
          {" "}<Button size="sm" disabled={busy} onClick={() => open(row)}>Review submitted PDF</Button>
        </div>
      ))}
      {review && (
        <div>
          <iframe title="Submitted Appointment Letter PDF" src={review.url} style={{ width: "100%", height: 500 }} />
          <FormField label="Comment (required for rejection)">
            <Textarea value={comment} maxLength={1000} onChange={(event) => setComment(event.target.value)} />
          </FormField>
          <Button disabled={busy} onClick={() => decide(true)}>Approve</Button>{" "}
          <Button variant="danger" disabled={busy || !comment.trim()} onClick={() => decide(false)}>Reject</Button>{" "}
          <Button disabled={busy} onClick={() => setReview(null)}>Close</Button>
        </div>
      )}
    </Card>
  );
};

export default AppointmentApprovalCard;
