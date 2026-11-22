import React from "react";
import { ArrowLeft, Wallet } from "lucide-react";
import { Alert, Button, Card, EmptyState, Page, PageHeader, Skeleton, StatCard } from "../../../../ui";
import styles from "../PayrollRunDetailPage.module.css";

const crumbs = (runId) => [{ label: "Run Payroll", to: "/app/payroll/run-payroll" }, { label: `Run #${runId}` }];

export const RunDetailSkeleton = ({ runId }) => (
  <Page aria-busy="true">
    <PageHeader breadcrumbs={crumbs(runId)}>
      <Skeleton width={260} height={28} />
      <Skeleton width={200} className={styles.skeletonGap} />
    </PageHeader>
    <div className={styles.stats}>
      {Array.from({ length: 5 }, (_, i) => (
        <StatCard key={i} loading label="" />
      ))}
    </div>
    <Card>
      <Skeleton lines={5} />
    </Card>
  </Page>
);

export const RunNotFound = ({ runId, error, onRetry }) => (
  <Page>
    <PageHeader breadcrumbs={crumbs(runId)} title={`Payroll run #${runId}`} />
    {error ? (
      <Alert tone="danger" title="Could not load this run" action={<Button size="sm" onClick={onRetry}>Try again</Button>}>
        {error}
      </Alert>
    ) : (
      <Card>
        <EmptyState
          icon={Wallet}
          title="Run not found"
          text="It may have been removed, or the link is wrong."
          action={
            <Button iconLeft={ArrowLeft} to="/app/payroll/run-payroll">
              Back to runs
            </Button>
          }
        />
      </Card>
    )}
  </Page>
);
