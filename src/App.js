import React, { Suspense, lazy } from "react";
import { Route, Routes, Navigate } from "react-router-dom";
import AdminLogin from "./Components/AdminLoginPage/Admin_Login";
import MainLayout from "./Components/Pages/MainLayout";
import RequireAuth from "./Components/Pages/RequireAuth";
import Careers from "./Components/Pages/Recruitment/Careers";
import Prejoin from "./Components/Pages/Recruitment/Prejoin";
import { screens as recruitmentScreens } from "./Components/Pages/Recruitment/Workspace";
import RecruitmentPage from "./Components/Pages/Recruitment/RecruitmentPage";
import DashboardPage from "./Components/Pages/Dashboard";
import EmployeeList from "./Components/Pages/Employee/EmployeeList";
import AddEmployeeFlow from "./Components/Pages/Employee/AddEmployeeFlow";
import AppointmentLettersPage from "./Components/Pages/Employee/AppointmentLettersPage";
import AddLocationPage from "./Components/Pages/Location/AddLocation";
import LeavePage from "./Components/Pages/Leave/LeavePage";
import AttendancePage from "./Components/Pages/Attendance/AttendancePage";
import ShiftManagementPage from "./Components/Pages/Attendance/Shifts/ShiftManagementPage";

import RunPayrollPage from './Components/Pages/Payroll/RunPayrollPage';
import PayrollRunDetailPage from './Components/Pages/Payroll/PayrollRunDetailPage';
import PayBatchPage from './Components/Pages/Payroll/PayBatchPage';
import PayGroupEditorPage from './Components/Pages/Payroll/PayGroups/PayGroupEditorPage';
import PayrollSummaryPage from './Components/Pages/Payroll/PayrollSummary/PayrollSummaryPage';
import ReportsPage from './Components/Pages/Reports/ReportsPage';
import DataCheckPage from './Components/Pages/DataCheck/DataCheckPage';
import SendEmailPage from './Components/Pages/SendEmail/SendEmailPage';
import AdvanceSalaryPage from './Components/Pages/Payroll/Advances/AdvanceSalaryPage';
import FinalSettlementsPage from './Components/Pages/Payroll/Settlements/FinalSettlementsPage';
import SettlementEditorPage from './Components/Pages/Payroll/Settlements/SettlementEditorPage';
import OrganisationPage from './Components/Pages/Organisation/OrganisationPage';
import SettingsPage from './Components/Pages/Settings/SettingsPage';
import HelpCenterPage from './Components/Pages/Help/HelpCenterPage';
import Redirect from './Components/Shared/Redirect';
import SupportLoginPage from "./Components/Support/SupportLoginPage";
import CompanyCodePage from "./Components/AdminLoginPage/CompanyCodePage";

import PortalLayout from "./Components/Portal/PortalLayout";
import MyProfilePage from "./Components/Portal/MyProfilePage";
import ChangePasswordPage from "./Components/Portal/ChangePasswordPage";
import MyAttendancePage from "./Components/Portal/MyAttendancePage";
import ApplyLeavePage from "./Components/Portal/ApplyLeavePage";
import ApplyPermissionPage from "./Components/Portal/ApplyPermissionPage";
import ApplyWfhPage from "./Components/Portal/ApplyWfhPage";
import MissedPunchPage from "./Components/Portal/MissedPunchPage";
import MyRequestsPage from "./Components/Portal/MyRequestsPage";
import LeaveBalancePage from "./Components/Portal/LeaveBalancePage";
import TeamApprovalsPage from "./Components/Portal/TeamApprovalsPage";
import TeamCalendarPage from "./Components/Portal/TeamCalendarPage";
import MarkAttendancePage from "./Components/Portal/MarkAttendancePage";
import { isNativeApp } from "./services/mobileAttendance/native";
import MyPayslipsPage from "./Components/Portal/MyPayslipsPage";
import MyAppointmentLettersPage from "./Components/Portal/MyAppointmentLettersPage";
import ResignationDashboardPage from "./Components/Portal/ResignationDashboardPage";
import RaiseResignationPage from "./Components/Portal/RaiseResignationPage";
import ResignationDetailPage from "./Components/Portal/ResignationDetailPage";
import TeamResignationsPage from "./Components/Portal/TeamResignationsPage";
import TeamResignationDetailPage from "./Components/Portal/TeamResignationDetailPage";
import ResignationAdminPage from "./Components/Pages/Resignation/ResignationAdminPage";
import ResignationRequestPage from "./Components/Pages/Resignation/ResignationRequestPage";
import BankChangePage from "./Components/Portal/BankChangePage";
import MyBankChangeRequestsPage from "./Components/Portal/MyBankChangeRequestsPage";
import BankChangeAdminPage from "./Components/Pages/BankChange/BankChangeAdminPage";
import BankChangeRequestPage from "./Components/Pages/BankChange/BankChangeRequestPage";

import { EmployeeProvider } from "./Contexts/EmployeeContext";
import { ReferenceDataProvider } from "./Contexts/ReferenceDataContext";
import { DepartmentProvider } from "./Contexts/DepartmentContext";
import { LeaveTypesProvider } from "./Contexts/LeaveTypesContext";
// Provider console (Staunch staff only), loaded on demand.
const ConsoleApp = lazy(() => import("./console/ConsoleApp"));


// Old URLs, kept working after configuration moved to Organisation and Settings.
const LEGACY_REDIRECTS = [
  ["organization", "/app/organisation"],
  ["department", "/app/organisation/departments"],
  ["department/add", "/app/organisation/departments/add"],
  ["designation", "/app/organisation/designations"],
  ["designation/add", "/app/organisation/designations/add"],
  ["locations", "/app/organisation/locations"],
  ["employee-logins", "/app/settings/users/employee-logins"],
  ["templates", "/app/dashboard"],
  ["payroll/schedule", "/app/settings/payroll/pay-schedule"],
  ["payroll/period", "/app/settings/payroll/pay-schedule"],
  ["payroll/components", "/app/settings/payroll/components"],
  ["payroll/pay-groups", "/app/settings/payroll/pay-groups"],
  ["payroll/compliance", "/app/settings/payroll/statutory"],
  ["payroll/round-rules", "/app/settings/payroll/round-rules"],
  ["payroll/approval-flow", "/app/settings/payroll/approval-flow"],
  ["payroll/direct-deposits", "/app/settings/payroll/company-bank"],
  ["payroll/payslip-settings", "/app/settings/payroll/payslip-settings"],
];

// HR reference data is loaded only inside the HR section, so employee
// portal users never trigger HR-only API calls.
const HrProviders = ({ children }) => (
  <ReferenceDataProvider>
    <EmployeeProvider>
      <DepartmentProvider>
        <LeaveTypesProvider>{children}</LeaveTypesProvider>
      </DepartmentProvider>
    </EmployeeProvider>
  </ReferenceDataProvider>
);

function App() {
  return (
    <Routes>
      <Route path="/careers/:slug?/:job?" element={<Careers />} />
      <Route path="/prejoin" element={<Prejoin />} />
      <Route path="/" element={<AdminLogin />} />
      <Route path="/login" element={<AdminLogin />} />
      <Route path="/company" element={<CompanyCodePage />} />
      <Route path="/support-login" element={<SupportLoginPage />} />
      <Route path="/console/*" element={<Suspense fallback={null}><ConsoleApp /></Suspense>} />
      <Route path="/change-password" element={<RequireAuth area="any"><ChangePasswordPage standalone /></RequireAuth>} />
      <Route
        path="/portal"
        element={
          <RequireAuth area="portal">
            <PortalLayout />
          </RequireAuth>
        }
      >
        <Route index element={<Navigate to={isNativeApp() ? "/portal/mark-attendance" : "/portal/profile"} replace />} />
        <Route path="mark-attendance" element={<MarkAttendancePage />} />
        <Route path="profile" element={<MyProfilePage />} />
        <Route path="attendance" element={<MyAttendancePage />} />
        <Route path="apply-leave" element={<ApplyLeavePage />} />
        <Route path="apply-permission" element={<ApplyPermissionPage />} />
        <Route path="apply-wfh" element={<ApplyWfhPage />} />
        <Route path="missed-punch" element={<MissedPunchPage />} />
        <Route path="requests" element={<MyRequestsPage />} />
        <Route path="leave-balance" element={<LeaveBalancePage />} />
        <Route path="team-approvals" element={<TeamApprovalsPage />} />
        <Route path="interviews" element={<RecruitmentPage portal screen="interviews" />} />
        <Route path="hiring-requests" element={<RecruitmentPage portal />} />
        <Route path="team-calendar" element={<TeamCalendarPage />} />
        <Route path="payslips" element={<MyPayslipsPage />} />
        <Route path="appointment-letters" element={<MyAppointmentLettersPage />} />
        <Route path="bank-change" element={<BankChangePage />} />
        <Route path="bank-change-requests" element={<MyBankChangeRequestsPage />} />
        <Route path="resignation" element={<ResignationDashboardPage />} />
        <Route path="resignation/new" element={<RaiseResignationPage />} />
        <Route path="resignation/:id" element={<ResignationDetailPage />} />
        <Route path="team-resignations" element={<TeamResignationsPage />} />
        <Route path="team-resignations/:id" element={<TeamResignationDetailPage />} />
        <Route path="change-password" element={<ChangePasswordPage />} />
        <Route path="*" element={<Navigate to="/portal/profile" replace />} />
      </Route>
      <Route
        path="/app"
        element={
          <RequireAuth area="hr">
            <HrProviders>
              <MainLayout />
            </HrProviders>
          </RequireAuth>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="employee" element={<EmployeeList />} />
        <Route path="employee/add" element={<AddEmployeeFlow />} />
        <Route path="employee/edit/:id" element={<AddEmployeeFlow />} />
        <Route path="appointment-letters" element={<AppointmentLettersPage />} />
        <Route path="locations/add" element={<AddLocationPage />} />

        <Route path="organisation/*" element={<OrganisationPage />} />
        <Route path="settings/*" element={<SettingsPage />} />
        <Route path="recruitment" element={<Navigate to="/app/recruitment/dashboard" replace />} />
        {Object.keys(recruitmentScreens).map(screen=><Route key={screen} path={"recruitment/"+screen}
          element={<RecruitmentPage screen={screen}/>}/>)}
        <Route path="recruitment/requests" element={<RecruitmentPage />} />
        <Route path="recruitment/openings/:recordId?" element={<RecruitmentPage showOpenings />} />
        <Route path="recruitment/candidates/:recordId" element={<RecruitmentPage screen="candidates" />} />
        <Route path="recruitment/prejoin/:recordId" element={<RecruitmentPage screen="prejoin" />} />
        <Route path="settings/recruitment" element={<RecruitmentPage screen="careers" />} />
        <Route path="settings/payroll/pay-groups/:id" element={<PayGroupEditorPage />} />
        <Route path="account/change-password" element={<ChangePasswordPage />} />
        <Route path="help" element={<HelpCenterPage />} />

        <Route path="leave/*" element={<LeavePage />} />
        <Route path="attendance/*" element={<AttendancePage />} />
        <Route path="shifts" element={<ShiftManagementPage />} />

        <Route path="resignation/request/:id" element={<ResignationRequestPage />} />
        <Route path="resignation/*" element={<ResignationAdminPage />} />

        <Route path="bank-change/request/:id" element={<BankChangeRequestPage />} />
        <Route path="bank-change/*" element={<BankChangeAdminPage />} />

        <Route path="payroll/run-payroll" element={<RunPayrollPage />} />
        <Route path="payroll/run-payroll/:runId" element={<PayrollRunDetailPage />} />
        <Route path="payroll/pay-batch" element={<PayBatchPage />} />
        <Route path="payroll/summary" element={<PayrollSummaryPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="data-check" element={<DataCheckPage />} />
        <Route path="send-email" element={<SendEmailPage />} />
        <Route path="payroll/advance-salary" element={<AdvanceSalaryPage />} />
        <Route path="payroll/final-settlements" element={<FinalSettlementsPage />} />
        <Route path="payroll/final-settlements/new" element={<SettlementEditorPage />} />
        <Route path="payroll/final-settlements/:id" element={<SettlementEditorPage />} />
        <Route path="payroll" element={<Navigate to="/app/payroll/run-payroll" replace />} />

        {LEGACY_REDIRECTS.map(([from, to]) => (
          <Route key={from} path={from} element={<Redirect to={to} />} />
        ))}


        <Route path="*" element={<div>App Section Not Found</div>} />
      </Route>
      <Route path="*" element={<div>Page Not Found</div>} />
    </Routes>
  );
}

export default App;
