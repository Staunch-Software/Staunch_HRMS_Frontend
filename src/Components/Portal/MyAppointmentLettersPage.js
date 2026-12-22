import React, { useCallback, useEffect, useState } from "react";
import { Alert, Button, Card, Page, PageHeader, formatDate } from "../../ui";
import { appointmentLetterApi } from "../../services/appointmentLetterApi";

const MyAppointmentLettersPage = () => {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try {
      setRows(await appointmentLetterApi.mine());
      setError("");
    } catch (err) { setError(err.message || "Could not load Appointment Letters."); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const download = async (id) => {
    try { await appointmentLetterApi.download(id); }
    catch (err) { setError(err.message || "Could not download the PDF."); }
  };
  return (
    <Page>
      <PageHeader subtitle="Published Appointment Letters available to you." />
      {error && <Alert tone="danger">{error}</Alert>}
      <Card>
        {rows.length === 0 && <p>No published Appointment Letters.</p>}
        {rows.map((row) => (
          <p key={row.id}>
            Version {row.version_number} — Published {formatDate(row.published_at)}{" "}
            <Button size="sm" onClick={() => download(row.id)}>Download PDF</Button>
          </p>
        ))}
      </Card>
    </Page>
  );
};

export default MyAppointmentLettersPage;
