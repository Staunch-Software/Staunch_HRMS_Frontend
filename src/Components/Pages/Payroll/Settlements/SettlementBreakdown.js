import React from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  DataTable,
  Grid,
  IconButton,
  KeyValue,
  formatCurrency,
  formatNumber,
} from "../../../../ui";
import { basisLabel } from "./settlementUtils";
import styles from "./Settlements.module.css";

const LinesCard = ({ title, lines, total, canEditLines, onRemoveLine, removingId }) => {
  const columns = [
    {
      key: "label",
      header: "Component",
      render: (l) => (
        <span className={styles.lineLabel}>
          <span>
            {l.label} {l.manual && <Badge tone="neutral" size="sm">Manual</Badge>}
          </span>
          {l.basis && <span className={styles.basis}>{l.basis}</span>}
          {l.notes && <span className={styles.basis}>{l.notes}</span>}
        </span>
      ),
    },
    { key: "amount", header: "Amount", align: "right", width: 140, render: (l) => formatCurrency(l.amount, { decimals: true }) },
  ];

  return (
    <Card padding="none" title={title}>
      <DataTable
        dense
        columns={columns}
        rows={lines}
        rowKey={(l, i) => l.id ?? `${l.code}-${i}`}
        caption={title}
        rowActions={
          canEditLines
            ? (l) =>
                l.manual && l.id ? (
                  <IconButton
                    icon={Trash2}
                    label="Remove line"
                    size="sm"
                    variant="danger"
                    disabled={removingId === l.id}
                    onClick={() => onRemoveLine(l)}
                  />
                ) : null
            : undefined
        }
        emptyState={{ title: `No ${title.toLowerCase()}` }}
      />
      <div className={styles.totals}>
        <span>
          Total {title.toLowerCase()}: <strong>{formatCurrency(total, { decimals: true })}</strong>
        </span>
      </div>
    </Card>
  );
};

const SettlementBreakdown = ({ settlement, canEditLines, addLineHint, onAddLine, onRemoveLine, removingId }) => {
  const lines = settlement.lines || [];
  const earnings = lines.filter((l) => l.type === "EARNING");
  const deductions = lines.filter((l) => l.type === "DEDUCTION");
  const basis = settlement.basis || {};
  const net = Number(settlement.net_payable);

  return (
    <>
      {settlement.warnings?.length > 0 && (
        <Alert tone="warning" title="Check before approving">
          <ul className={styles.warnings}>
            {settlement.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </Alert>
      )}

      <Card
        title="Calculated settlement"
        subtitle={settlement.service?.label ? `Service: ${settlement.service.label}` : undefined}
        actions={
          onAddLine && (
            <Button
              size="sm"
              iconLeft={Plus}
              onClick={onAddLine}
              disabled={!canEditLines}
              title={canEditLines ? undefined : addLineHint}
            >
              Add line
            </Button>
          )
        }
      >
        <KeyValue
          columns={3}
          items={[
            { label: "Notice period", value: settlement.notice_period_days != null ? `${settlement.notice_period_days} days` : "" },
            { label: "Notice served", value: settlement.notice_served_days != null ? `${settlement.notice_served_days} days` : "" },
            {
              label: "Notice shortfall",
              value:
                settlement.notice_shortfall_days != null
                  ? `${settlement.notice_shortfall_days} days${settlement.notice_recovery_waived ? " (recovery waived)" : ""}`
                  : "",
            },
            {
              label: "LOP days",
              value:
                settlement.lop_days != null
                  ? `${formatNumber(settlement.lop_days)} (${settlement.lop_source === "ATTENDANCE" ? "from attendance" : "entered by HR"})`
                  : "",
            },
            { label: "Monthly Basic + DA", value: formatCurrency(basis.monthly_basic_da) },
            { label: "Monthly gross", value: formatCurrency(basis.monthly_gross) },
            {
              label: "Encashment day rate",
              value:
                basis.encashment_day_rate != null
                  ? `${formatCurrency(basis.encashment_day_rate, { decimals: true })}${basis.encashment_basis ? ` (${basisLabel(basis.encashment_basis)})` : ""}`
                  : "",
            },
            { label: "Gratuity years", value: basis.gratuity_years != null ? formatNumber(basis.gratuity_years) : "" },
          ]}
        />
      </Card>

      <Grid min={360}>
        <LinesCard
          title="Earnings"
          lines={earnings}
          total={settlement.total_earnings}
          canEditLines={canEditLines}
          onRemoveLine={onRemoveLine}
          removingId={removingId}
        />
        <LinesCard
          title="Deductions"
          lines={deductions}
          total={settlement.total_deductions}
          canEditLines={canEditLines}
          onRemoveLine={onRemoveLine}
          removingId={removingId}
        />
      </Grid>

      <Card padding="none">
        <div className={styles.net}>
          <span className={styles.netLabel}>{net < 0 ? "Net recoverable from employee" : "Net payable to employee"}</span>
          <span className={`${styles.netValue} ${net < 0 ? styles.negative : ""}`}>
            {formatCurrency(Math.abs(net), { decimals: true })}
          </span>
          {settlement.net_in_words && <span className={styles.netWords}>{settlement.net_in_words}</span>}
        </div>
      </Card>
    </>
  );
};

export default SettlementBreakdown;
