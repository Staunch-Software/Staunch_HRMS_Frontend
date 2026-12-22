// Settings: all configuration, grouped by module, under /app/settings/*.
import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import styles from "./SettingsPage.module.css";
import SettingsSubNav from "./SettingsSubNav";
import AttendanceSettingsContent from "../Attendance/AttendanceSettingsContent";
import OfficeLocationsPage from "./OfficeLocationsPage";
import LeaveTypesContent from "../Leave/LeaveTypesContent";
import AddLeaveTypePage from "../Leave/AddLeaveTypePage";
import PaySchedulePage from "../Payroll/PaySchedulePage";
import SalaryComponentsPage from "../Payroll/SalaryComponentsPage";
import PayGroupsPage from "../Payroll/PayGroupsPage";
import CompanyBankSettingsPage from "../Payroll/CompanyBankSettingsPage";
import EmployeeLoginsPage from "../EmployeeLogins/EmployeeLoginsPage";
import StatutorySettingsContent from "./StatutorySettingsContent";
import RoundingRulesContent from "./RoundingRulesContent";
import PayslipSettingsContent from "./PayslipSettingsContent";
import ApprovalWorkflowContent from "./ApprovalWorkflowContent";
import ActivityHistoryPage from "./activity/ActivityHistoryPage";
import EmailSettingsContent from "./EmailSettingsContent";
import ExemptEmployeesContent from "./ExemptEmployeesContent";
import GoLiveDataContent from "./GoLiveDataContent";
import IntegrationsContent from "./IntegrationsContent";
import RecruitmentSetupContent from "./RecruitmentSetupContent";
import SignInSettingsContent from "./SignInSettingsContent";
import AccessRequestsPage from "../AccessRequests/AccessRequestsPage";

const SettingsPage = () => {
  return (
    <div className={styles.page}>
      <SettingsSubNav />

      <section className={styles.content}>
        <Routes>
          <Route index element={<Navigate to="attendance" replace />} />
          <Route path="attendance" element={<AttendanceSettingsContent />} />
          <Route path="attendance/office-locations" element={<OfficeLocationsPage />} />
          <Route path="leave" element={<Navigate to="leave-types" replace />} />
          <Route path="leave/leave-types" element={<LeaveTypesContent />} />
          <Route path="leave/leave-types/add" element={<AddLeaveTypePage />} />
          <Route path="leave/leave-types/:id/edit" element={<AddLeaveTypePage />} />
          <Route path="leave/approval-workflow" element={<ApprovalWorkflowContent />} />
          <Route path="payroll" element={<Navigate to="pay-schedule" replace />} />
          <Route path="payroll/pay-schedule" element={<PaySchedulePage />} />
          <Route path="payroll/components" element={<SalaryComponentsPage />} />
          <Route path="payroll/pay-groups" element={<PayGroupsPage />} />
          <Route path="payroll/statutory" element={<StatutorySettingsContent />} />
          <Route path="payroll/round-rules" element={<RoundingRulesContent />} />
          <Route path="payroll/payslip-settings" element={<PayslipSettingsContent />} />
          <Route path="payroll/approval-flow" element={<ApprovalWorkflowContent />} />
          <Route path="payroll/company-bank" element={<CompanyBankSettingsPage />} />
          <Route path="payroll/go-live-data" element={<GoLiveDataContent />} />
          <Route path="users" element={<Navigate to="employee-logins" replace />} />
          <Route path="users/employee-logins" element={<EmployeeLoginsPage />} />
          <Route path="users/activity" element={<ActivityHistoryPage />} />
          <Route path="users/exemptions" element={<ExemptEmployeesContent />} />
          <Route path="users/sign-in" element={<SignInSettingsContent />} />
          <Route path="users/access-requests" element={<AccessRequestsPage />} />
          <Route path="notifications" element={<Navigate to="email" replace />} />
          <Route path="notifications/email" element={<EmailSettingsContent />} />
          <Route path="recruitment" element={<Navigate to="team" replace />} />
          <Route path="recruitment/team" element={<RecruitmentSetupContent />} />
          <Route path="integrations" element={<IntegrationsContent />} />
          <Route path="*" element={<Navigate to="/app/settings/attendance" replace />} />
        </Routes>
      </section>
    </div>
  );
};

export default SettingsPage;
