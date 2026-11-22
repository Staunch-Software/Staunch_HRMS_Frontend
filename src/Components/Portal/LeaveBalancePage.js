import React, { useEffect, useState } from "react";
import { CalendarPlus, PartyPopper, Scale } from "lucide-react";
import PageHeader, { Page } from "../../ui/PageHeader";
import Card from "../../ui/Card";
import Alert from "../../ui/Alert";
import Button from "../../ui/Button";
import DataTable from "../../ui/DataTable";
import EmptyState from "../../ui/EmptyState";
import SegmentedControl from "../../ui/SegmentedControl";
import BalanceCards from "./PortalBalanceCards";
import { formatDate, leaveApiService } from "../../services/leaveApiService";

const HOLIDAY_COLUMNS = [
  { key: "date", header: "Date", render: (h) => formatDate(h.date) },
  { key: "weekday", header: "Day", render: (h) => new Date(`${h.date}T00:00:00`).toLocaleDateString("en-IN", { weekday: "long" }) },
  { key: "name", header: "Holiday" },
];

const LeaveBalancePage = () => {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [data, setData] = useState(null);
  const [holidays, setHolidays] = useState([]);
  const [holidaysLoading, setHolidaysLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setData(null);
    setHolidaysLoading(true);
    leaveApiService.me
      .balances(year)
      .then(setData)
      .catch((err) => setError(err.message || "Could not load your leave balance."));
    leaveApiService.me
      .holidays(year)
      .then((rows) => setHolidays(rows || []))
      .catch(() => setHolidays([]))
      .finally(() => setHolidaysLoading(false));
  }, [year]);

  return (
    <Page>
      <PageHeader
        subtitle="Available = balance minus requests still awaiting approval."
        actions={
          <>
            <SegmentedControl ariaLabel="Year" value={year} onChange={setYear}
              options={[currentYear - 1, currentYear, currentYear + 1].map((y) => ({ value: y, label: String(y) }))} />
            <Button variant="primary" iconLeft={CalendarPlus} to="/portal/apply-leave">Apply leave</Button>
          </>
        }
      />
      {error && <Alert tone="danger">{error}</Alert>}
      {!error && data && data.balances.length === 0 ? (
        <Card>
          <EmptyState icon={Scale} title={`No leave balances for ${year}`} text="HR has not credited leave for this year." />
        </Card>
      ) : (
        !error && <BalanceCards balances={data?.balances || []} loading={!data} detailed />
      )}
      <Card title={`Holidays ${year}`} padding="none">
        <DataTable
          columns={HOLIDAY_COLUMNS}
          rows={holidays}
          rowKey="date"
          loading={holidaysLoading}
          skeletonRows={4}
          emptyState={{ icon: PartyPopper, title: `No holidays published for ${year}` }}
          caption={`Holidays ${year}`}
        />
      </Card>
    </Page>
  );
};

export default LeaveBalancePage;
