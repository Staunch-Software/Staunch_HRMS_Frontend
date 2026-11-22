// Option lists and helpers shared by the Add/Edit Employee wizard steps.
import React from "react";
import { Plus } from "lucide-react";
import styles from "./WizardStep.module.css";

export const ADD_NEW_LOCATION_VALUE = "__ADD_NEW_LOCATION__";
export const ADD_NEW_DESIGNATION_VALUE = "__ADD_NEW_DESIGNATION__";
export const ADD_NEW_DEPARTMENT_VALUE = "__ADD_NEW_DEPARTMENT__";
export const NO_ITEMS_MESSAGE_VALUE = "__NO_ITEMS_MESSAGE__";
export const SELECT_DEPT_FIRST_VALUE = "__SELECT_DEPT_FIRST__";

const ADD_NEW_VALUES = [ADD_NEW_LOCATION_VALUE, ADD_NEW_DESIGNATION_VALUE, ADD_NEW_DEPARTMENT_VALUE];

// "+ Add New ..." rows render as a primary action row inside the menu.
export const formatAddNewOption = (option) =>
  ADD_NEW_VALUES.includes(option.value) ? (
    <span className={styles.addNewOption}>
      <Plus aria-hidden="true" />
      {option.label.replace(/^\+\s*/, "")}
    </span>
  ) : (
    option.label
  );

const toOptions = (values) => values.map((value) => ({ value, label: value }));

export const differentlyAbledOptions = toOptions(["Yes", "No", "Prefer not to say"]);
export const maritalStatusOptions = toOptions(["Single", "Married", "Prefer not to say"]);
export const genderOptions = toOptions(["Male", "Female", "Other", "Prefer not to say"]);
export const bloodGroupOptions = toOptions(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Prefer not to say"]);

export const indianStatesOptions = toOptions([
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh",
  "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep",
  "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry",
  "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand",
  "West Bengal",
]);

export const EMPLOYMENT_TYPES = ["Permanent", "Contract", "Apprentice", "Internship", "Trainee", "Probation"];
export const YES_NO = ["Yes", "No"];

// Keeps an imported value (e.g. "A1+") selectable even if it isn't a standard option.
export const withCurrentOption = (options, current) =>
  current && !options.some((option) => option.value === current)
    ? [...options, { value: current, label: current }]
    : options;

export const todayIsoDate = () => new Date().toISOString().split("T")[0];
