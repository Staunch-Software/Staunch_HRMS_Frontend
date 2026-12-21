import React, { useEffect, useMemo, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Page, Tabs } from "../../../ui";
import ResignationListPage from "./ResignationListPage";
import NoticePeriodPage from "./NoticePeriodPage";
import ChecklistTrackingPage from "./ChecklistTrackingPage";
import SettlementIntegrationPage from "./SettlementIntegrationPage";
import LetterGenerationPage from "./LetterGenerationPage";
import DocumentApprovalsPage from "./DocumentApprovalsPage";
import { resignationApiService } from "../../../services/resignationApiService";

// countKey: field of GET /resignations/counts shown as the tab badge.
const TABS = [
  { to: "/app/resignation/all", label: "All", countKey: "all" },
  { to: "/app/resignation/pending-manager", label: "Pending manager", countKey: "pending_manager" },
  { to: "/app/resignation/pending-hr", label: "Pending HR", countKey: "pending_hr" },
  { to: "/app/resignation/approved", label: "Approved", countKey: "approved" },
  { to: "/app/resignation/rejected", label: "Rejected", countKey: "rejected" },
  { to: "/app/resignation/completed", label: "Completed", countKey: "completed" },
  { to: "/app/resignation/document-approvals", label: "Letters awaiting HR", countKey: "documents_awaiting_hr" },
];

const COUNT_REFRESH_MS = 60000;

const useCounts = () => {
  const { pathname } = useLocation();
  const [counts, setCounts] = useState({});
  useEffect(() => {
    let cancelled = false;
    const load = () =>
      resignationApiService.hr
        .counts()
        .then((data) => !cancelled && setCounts(data || {}))
        .catch(() => {});
    load();
    const timer = setInterval(load, COUNT_REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [pathname]);
  return counts;
};

const ResignationAdminPage = () => {
  const { pathname } = useLocation();
  const counts = useCounts();
  const tabs = useMemo(
    () => TABS.map(({ countKey, ...tab }) => (counts[countKey] !== undefined ? { ...tab, count: counts[countKey] } : tab)),
    [counts]
  );
  const showTabs = TABS.some((tab) => pathname.startsWith(tab.to));

  return (
    <Page>
      {showTabs && <Tabs items={tabs} ariaLabel="Resignation requests" />}
      <Routes>
        <Route index element={<Navigate to="all" replace />} />
        <Route path="all" element={<ResignationListPage view="all" />} />
        <Route path="pending-manager" element={<ResignationListPage view="pending_manager" />} />
        <Route path="pending-hr" element={<ResignationListPage view="pending_hr" />} />
        <Route path="approved" element={<ResignationListPage view="approved" />} />
        <Route path="rejected" element={<ResignationListPage view="rejected" />} />
        <Route path="completed" element={<ResignationListPage view="completed" />} />
        <Route path="notice-period" element={<NoticePeriodPage mode="notice" />} />
        <Route path="lwd-verification" element={<NoticePeriodPage mode="lwd" />} />
        <Route path="handover" element={<ChecklistTrackingPage mode="handover" />} />
        <Route path="asset-clearance" element={<ChecklistTrackingPage mode="asset" />} />
        <Route path="final-settlement" element={<SettlementIntegrationPage />} />
        <Route path="relieving-letters" element={<LetterGenerationPage docType="RELIEVING" />} />
        <Route path="experience-letters" element={<LetterGenerationPage docType="EXPERIENCE" />} />
        <Route path="document-approvals" element={<DocumentApprovalsPage />} />
        <Route path="*" element={<Navigate to="/app/resignation/all" replace />} />
      </Routes>
    </Page>
  );
};

export default ResignationAdminPage;
