// Employee portal: payslips of the caller's released payroll runs, as PDFs.
import React, { useCallback, useEffect, useState } from "react";
import { Download, FileText } from "lucide-react";
import { Alert, Button, Card, DataTable, Page, PageHeader, formatCurrency, formatDate, useToast } from "../../ui";
import { payslipApiService } from "../../services/payslipApiService";
import MyAdvancesCard from "./MyAdvancesCard";

const MyPayslipsPage = () => {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(null);

  const load = useCallback(async () => {
    setError("");
    try {
      setRows((await payslipApiService.listMyPayslips()) || []);
    } catch (err) {
      setError(err.message || "Could not load your payslips.");
      setRows([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const download = async (row) => {
    setDownloading(row.run_id);
    try {
      await payslipApiService.downloadMyPayslip(row.run_id, row.month_label);
    } catch (err) {
      toast.error(err.message || "Could not download the payslip.", "Download failed");
    } finally {
      setDownloading(null);
    }
  };

  const columns = [
    { key: "month_label", header: "Month", sortable: true, sortValue: (r) => r.period_end, render: (r) => <strong>{r.month_label}</strong> },
    { key: "pay_date", header: "Pay date", render: (r) => formatDate(r.pay_date) },
    { key: "gross_earnings", header: "Gross", align: "right", render: (r) => formatCurrency(r.gross_earnings) },
    { key: "total_deductions", header: "Deductions", align: "right", render: (r) => formatCurrency(r.total_deductions) },
    { key: "net_pay", header: "Net pay", align: "right", render: (r) => <strong>{formatCurrency(r.net_pay)}</strong> },
  ];

  return (
    <Page>
      <PageHeader subtitle="Download your monthly payslips. A payslip appears here once HR releases the payroll run. If it opens with a password, use the one HR announced (PAN or date of birth)." />
      {error && (
        <Alert tone="danger" title="Payslips could not be loaded" action={<Button size="sm" onClick={load}>Retry</Button>}>
          {error}
        </Alert>
      )}
      <Card padding="none">
        <DataTable stackOnMobile
          columns={columns}
          rows={rows || []}
          rowKey="run_id"
          loading={rows === null}
          rowActions={(r) => (
            <Button size="sm" iconLeft={Download} loading={downloading === r.run_id} onClick={() => download(r)}>
              Download PDF
            </Button>
          )}
          caption="My payslips"
          emptyState={{ icon: FileText, title: "No payslips yet", text: "Your payslips appear here after payroll is released." }}
        />
      </Card>
      <MyAdvancesCard />
    </Page>
  );
};

export default MyPayslipsPage;
