import React, { useEffect, useState } from "react";
import { Alert, Card, DataTable, Page, PageHeader, Select } from "../../ui";
import { consoleApi } from "../consoleApi";
import { when } from "../format";

const ActivityPage = () => {
  const [slug, setSlug] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    document.title = "Activity · Staunch HRMS Console";
    consoleApi.customers().then(setCustomers).catch(() => {});
  }, []);

  useEffect(() => {
    setRows(null);
    consoleApi.audit(slug).then(setRows).catch((err) => setError(err.message));
  }, [slug]);

  return (
    <Page>
      <PageHeader title="Activity" subtitle="Every action taken in the console: sign-ins, customers, support access, releases."
        actions={
          <div style={{ minWidth: 260 }}>
            <Select isClearable placeholder="All customers" value={slug}
              options={customers.map((c) => ({ value: c.slug, label: `${c.name} (${c.slug})` }))} onChange={setSlug} />
          </div>
        } />
      {error && <Alert tone="danger" title="Could not load activity">{error}</Alert>}
      <Card padding="none">
        <DataTable rows={rows || []} loading={!rows && !error} emptyState={{ title: "Nothing recorded yet" }}
          columns={[
            { key: "at", header: "When", minWidth: 150, render: (a) => when(a.at) },
            { key: "actor", header: "Who" },
            { key: "tenant_slug", header: "Customer", render: (a) => a.tenant_slug || "-" },
            { key: "summary", header: "What", minWidth: 320 },
            { key: "ip_address", header: "From", render: (a) => a.ip_address || "-" },
          ]} />
      </Card>
    </Page>
  );
};

export default ActivityPage;
