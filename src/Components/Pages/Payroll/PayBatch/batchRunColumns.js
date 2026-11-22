import React from "react";
import { StatusPill, formatDate } from "../../../../ui";
import RunSourceBadge from "../RunSourceBadge";
import { money, periodLabel, runTypeLabel } from "../runFormat";
import styles from "../PayBatchPage.module.css";

export const buildBatchRunColumns = (scheduleName) => [
  {
    key: "id",
    header: "Run",
    sortable: true,
    render: (run) => (
      <span className={styles.runName}>
        <span className={styles.runTitle}>Run #{run.id}</span>
        <span className={styles.runMeta}>{runTypeLabel(run.runType)}</span>
      </span>
    ),
  },
  {
    key: "periodStart",
    header: "Period",
    sortable: true,
    render: (run) => <span className={styles.nowrap}>{periodLabel(run.periodStart, run.periodEnd)}</span>,
  },
  { key: "schedule", header: "Pay schedule", sortable: true, accessor: (run) => scheduleName(run.payScheduleId) },
  {
    key: "payDate",
    header: "Pay date",
    sortable: true,
    render: (run) => <span className={styles.nowrap}>{formatDate(run.payDate)}</span>,
  },
  {
    key: "status",
    header: "Status",
    render: (run) => (
      <span className={styles.statusCell}>
        <StatusPill status={run.status} />
        <RunSourceBadge source={run.source} />
      </span>
    ),
  },
  { key: "totalNet", header: "Net pay", align: "right", sortable: true, render: (run) => money(run.totalNet) },
];
