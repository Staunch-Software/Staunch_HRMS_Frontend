// Read-only view of the income tax (TDS) slabs and regime settings payroll uses.
import React, { useEffect, useMemo, useState } from "react";
import { Landmark } from "lucide-react";
import { Alert, Badge, Card, DataTable, FormField, Grid, KeyValue, Page, PageHeader, Select, Skeleton, formatCurrency } from "../../../ui";
import { apiGet } from "../../../services/apiClient";
import { financialYearFor } from "../../../services/taxApiService";
import styles from "./StatutorySettings.module.css";

const REGIMES = ["New", "Old"];
const money = (v) => (v === null || v === undefined ? "-" : formatCurrency(Number(v)));
const pct = (v) => `${+(Number(v) * 100).toFixed(2)}%`;

const SLAB_COLUMNS = [
  { key: "income_from", header: "Taxable income from", align: "right", render: (s) => money(s.income_from) },
  { key: "income_to", header: "Up to", align: "right", render: (s) => (s.income_to === null ? "and above" : money(s.income_to)) },
  { key: "rate", header: "Rate", align: "right", render: (s) => pct(s.rate) },
];

const RegimeCard = ({ regime, config, slabs }) => (
  <Card
    padding="none"
    title={`${regime} regime`}
    actions={
      <>
        {config && !config.is_active && <Badge tone="danger" size="sm">Inactive</Badge>}
        {config?.is_verified && <Badge tone="success" size="sm" dot>Verified</Badge>}
      </>
    }
  >
    <div className={styles.body}>
      {config ? (
        <KeyValue
          items={[
            { label: "Standard deduction", value: money(config.standard_deduction) },
            { label: "Cess", value: pct(config.cess_rate) },
            { label: "Section 87A rebate up to", value: money(config.rebate_87a_max_amount) },
            { label: "For taxable income up to", value: money(config.rebate_87a_income_limit) },
            config.surcharge_bands?.length > 0 && {
              label: "Surcharge",
              span: 2,
              value: config.surcharge_bands.map((b) => `${pct(b.rate)} above ${money(b.above)}`).join(", "),
            },
            config.notes && { label: "Notes", span: 2, value: config.notes },
          ].filter(Boolean)}
        />
      ) : (
        <p className={styles.muted}>No {regime} regime configuration for this year.</p>
      )}
    </div>
    {slabs.length > 0 && (
      <DataTable columns={SLAB_COLUMNS} rows={slabs} dense caption={`${regime} regime tax slabs`} className={styles.slabs} />
    )}
  </Card>
);

const StatutorySettingsContent = () => {
  const [configs, setConfigs] = useState([]);
  const [slabs, setSlabs] = useState([]);
  const [year, setYear] = useState(financialYearFor());
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([apiGet("/statutory/tds-config"), apiGet("/statutory/tds-slabs")])
      .then(([cfg, sl]) => {
        setConfigs(cfg || []);
        setSlabs(sl || []);
      })
      .catch((err) => setError(err.message || "Could not load tax settings."))
      .finally(() => setLoading(false));
  }, []);

  const years = useMemo(() => {
    const all = new Set([...configs, ...slabs].map((r) => r.financial_year));
    all.add(year);
    return [...all].sort().reverse().map((y) => ({ value: y, label: y }));
  }, [configs, slabs, year]);

  return (
    <Page>
      <PageHeader
        subtitle="Income tax slabs and regime settings used to project monthly TDS. They are maintained centrally and are read-only here."
        actions={
          <FormField label="Financial year" layout="horizontal" className={styles.yearField}>
            <Select options={years} value={year} onChange={(v) => setYear(v)} isSearchable={false} size="sm" />
          </FormField>
        }
      />
      <Alert tone="warning" icon={Landmark} title="Professional Tax (PT) is on hold">
        PT slabs are not configured from this page yet.
      </Alert>
      {error && <Alert tone="danger" title="Tax settings could not be loaded">{error}</Alert>}
      {loading ? (
        <Grid min={420}>
          <Card><Skeleton lines={5} /></Card>
          <Card><Skeleton lines={5} /></Card>
        </Grid>
      ) : (
        <Grid min={420}>
          {REGIMES.map((regime) => (
            <RegimeCard
              key={regime}
              regime={regime}
              config={configs.find((c) => c.financial_year === year && c.regime === regime)}
              slabs={slabs.filter((s) => s.financial_year === year && s.regime === regime)}
            />
          ))}
        </Grid>
      )}
    </Page>
  );
};

export default StatutorySettingsContent;
