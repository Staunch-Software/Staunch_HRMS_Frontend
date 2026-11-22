// Organisation: departments, designations and work locations (/app/organisation/*).
import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Page, Tabs } from "../../../ui";
import { ORGANISATION_ITEMS } from "../navConfig";
import DepartmentList from "../Department/DepartmentList";
import AddDepartmentPage from "../Department/AddDepartment";
import DesignationList from "../Designation/DesignationList";
import AddDesignationPage from "../Designation/AddDesignation";
import LocationsPage from "./LocationsPage";

const TAB_ITEMS = ORGANISATION_ITEMS.map((item) => ({ to: item.path, label: item.label, icon: item.icon }));

const OrganisationPage = () => (
  <Page>
    <Tabs items={TAB_ITEMS} ariaLabel="Organisation sections" />
    <Routes>
      <Route index element={<Navigate to="departments" replace />} />
      <Route path="departments" element={<DepartmentList />} />
      <Route path="departments/add" element={<AddDepartmentPage />} />
      <Route path="departments/:id/edit" element={<AddDepartmentPage />} />
      <Route path="designations" element={<DesignationList />} />
      <Route path="designations/add" element={<AddDesignationPage />} />
      <Route path="locations" element={<LocationsPage />} />
      <Route path="*" element={<Navigate to="/app/organisation/departments" replace />} />
    </Routes>
  </Page>
);

export default OrganisationPage;
