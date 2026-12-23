import React, { useMemo, useState } from "react";
import { Download, FileArchive, PanelRightOpen, Users } from "lucide-react";
import { Button, Card, DataTable, IconButton, SearchInput, StatusPill, Toolbar, formatNumber, useToast } from "../../../../ui";
import { payslipApiService } from "../../../../services/payslipApiService";
import { money } from "../runFormat";
import BreakdownDrawer from "./BreakdownDrawer";
import EmailPayslipsButton from "./EmailPayslipsButton";
import styles from "../PayrollRunDetailPage.module.css";

const nameOf = (li) => li.employeeSnapshot?.name || String(li.employeeId);

const COLUMNS = [
  {
    key: "employee",
    header: "Employee",
    sortable: true,
    sortValue: nameOf,
    render: (li) => (
      <span className={styles.employee}>
        <span className={styles.employeeName}>{nameOf(li)}</span>
        {li.employeeSnapshot?.employee_code && <span className={styles.employeeCode}>{li.employeeSnapshot.employee_code}</span>}
      </span>
    ),
  },
  {
    key: "paidDays",
    header: "Paid days",
    align: "right",
    sortable: true,
    render: (li) => (li.paidDays === null || li.paidDays === undefined ? "-" : formatNumber(li.paidDays)),
  },
  { key: "grossEarnings", header: "Gross", align: "right", sortable: true, sortValue: (li) => Number(li.grossEarnings), render: (li) => money(li.grossEarnings) },
  { key: "totalDeductions", header: "Deductions", align: "right", sortable: true, sortValue: (li) => Number(li.totalDeductions), render: (li) => money(li.totalDeductions) },
  {
    key: "totalReimbursements",
    header: "Reimbursements",
    align: "right",
    sortable: true,
    sortValue: (li) => Number(li.totalReimbursements),
    render: (li) => money(li.totalReimbursements),
  },
  {
    key: "netPay",
    header: "Net pay",
    align: "right",
    sortable: true,
    sortValue: (li) => Number(li.netPay),
    render: (li) => <strong>{money(li.netPay)}</strong>,
  },
  { key: "status", header: "Status", sortable: true, render: (li) => <StatusPill status={li.status} size="sm" /> },
];

const LineItemsCard = ({ lineItems, loading, runId }) => {
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [downloading, setDownloading] = useState(null); // null | "zip" | line item id
  const [openId, setOpenId] = useState(null);
  const open = lineItems.find((li) => li.id === openId) || null;

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return lineItems;
    return lineItems.filter((li) => `${nameOf(li)} ${li.employeeSnapshot?.employee_code || ""}`.toLowerCase().includes(q));
  }, [lineItems, query]);

  const hasPayslips = Boolean(runId) && lineItems.some((li) => li.status === "Included");

  const downloadOne = async (li) => {
    setDownloading(li.id);
    try {
      await payslipApiService.downloadPayslip(runId, li.employeeId, li.employeeSnapshot?.employee_code);
    } catch (err) {
      toast.error(err.message || "Could not download the payslip.", "Download failed");
    } finally {
      setDownloading(null);
    }
  };

  const downloadAll = async () => {
    setDownloading("zip");
    try {
      await payslipApiService.downloadRunZip(runId);
    } catch (err) {
      toast.error(err.message || "Could not download the payslips.", "Download failed");
    } finally {
      setDownloading(null);
    }
  };

  return (
    <Card padding="none" title="Line items" subtitle="Select an employee to see how their pay was worked out">
      <Toolbar
        inset
        actions={
          hasPayslips && (
            <>
              <EmailPayslipsButton runId={runId} />
              <Button size="sm" iconLeft={FileArchive} loading={downloading === "zip"} onClick={downloadAll}>
                Download all payslips (ZIP)
              </Button>
            </>
          )
        }
      >
        <SearchInput value={query} onChange={setQuery} placeholder="Search employees" size="sm" />
      </Toolbar>
      <DataTable
        stackOnMobile
        columns={COLUMNS}
        rows={rows}
        loading={loading}
        pagination={{ pageSize: 25, pageSizeOptions: [25, 50, 100] }}
        onRowClick={(li) => setOpenId(li.id)}
        rowClassName={(li) => (li.errorMessage || li.status === "Error" ? styles.errorRow : undefined)}
        rowActions={(li) => (
          <>
            {hasPayslips && li.status === "Included" && (
              <IconButton
                icon={Download}
                label={`Download payslip for ${nameOf(li)}`}
                size="sm"
                disabled={downloading === li.id}
                onClick={() => downloadOne(li)}
              />
            )}
            <IconButton icon={PanelRightOpen} label={`View breakdown for ${nameOf(li)}`} size="sm" onClick={() => setOpenId(li.id)} />
          </>
        )}
        caption="Payroll run line items"
        emptyState={{ icon: Users, title: query ? "No employees match" : "No line items", text: query ? "Try a different search." : undefined }}
      />
      <BreakdownDrawer lineItem={open} onClose={() => setOpenId(null)} />
    </Card>
  );
};

export default LineItemsCard;
