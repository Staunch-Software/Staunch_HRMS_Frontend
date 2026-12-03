// What each Excel import expects. Kept in step with the backend readers:
// employee_import/workbook.py, attendance_settings.py (holidays),
// attendance/imports.py, excel_import/*_parser.py and
// payroll_import/excel_extract.py.

const XLSX = "Excel workbook (.xlsx). Not .xls or .csv";
const req = (name, format, example, aliases) => ({ name, required: true, format, example, aliases });
const opt = (name, format, example, aliases) => ({ name, required: false, format, example, aliases });

export const EMPLOYEE_MASTER_FORMAT = {
  title: "Employee master",
  summary: "One row per employee. Employee ID and Employee Name are required, every other column is optional.",
  facts: [
    ["File", `${XLSX}, up to 15 MB`],
    ["Sheet name", "Employee Master. Also read: NATS Employee Master, NATS, Staff & Internship Staffs, Relieved Employees. Other sheets are ignored."],
    ["Layout", "Headings in one of the first 5 rows, data below. Column order does not matter: headings are matched by name."],
    ["Matching", "By Employee ID. An existing ID is updated, a new ID is created. Rows without an ID are skipped."],
    ["Blank cells", "Keep the value already saved. Nothing is saved until you confirm the preview."],
  ],
  columns: [
    req("Employee ID", "Unique ID", "STEMP0999", "Emp Code, Emp ID, Employee Code, Emp No"),
    req("Employee Name", "Full name; the last word becomes the last name", "Arun Kumar", "Name, Emp Name"),
    opt("Gender", "Male / Female / Other", "Male"),
    opt("Date of Birth", "DD-MM-YYYY or an Excel date", "15-06-1995", "DOB"),
    opt("Mobile Number", "10 digits", "9876543210", "Mobile, Emp Mobile"),
    opt("Personal Email", "Email address", "arun@example.com", "Personal Email ID, Mail ID, Email"),
    opt("Department", "Created if it does not exist", "Software"),
    opt("Designation", "Created if it does not exist", "Software Engineer"),
    opt("Employment Type", "Permanent / Contract / Apprentice / Internship", "Permanent"),
    opt("Date of Joining", "DD-MM-YYYY or an Excel date", "01-04-2024", "DOJ"),
    opt("Work Location", "Created if it does not exist", "Chennai"),
    opt("Employee Status", "Active, or Resigned / Relieved / Inactive", "Active", "Status"),
    opt("PF Applicable", "Yes / No", "Yes", "PF (Yes/No)"),
    opt("PF UAN Number", "12 digits", "101234567890", "UAN, UAN Number"),
    opt("ESI Applicable", "Yes / No", "No", "ESI (Yes/No)"),
    opt("ESI Number", "ESI insurance number", "3100123456", "ESIC No"),
    opt("Bank Name", "Bank name", "ICICI Bank", "Bank"),
    opt("Account Number", "Digits only. Format the column as Text so Excel keeps leading zeros", "001234567890", "Bank A/C No, Account No"),
    opt("IFSC Code", "11 characters", "ICIC0000001", "IFSC"),
    opt("Certifications", "Free text"),
    opt("Highest Qualification", "Free text", "B.E", "Qualification"),
    opt("Year of Passing", "4-digit year", "2016"),
    opt("University", "Free text", "Anna University"),
    opt("Apprenticeship Type", "Apprentices only"),
    opt("Enrollment ID", "Apprentices only"),
    opt("Contract No", "Contract staff only"),
    opt("Contract Start Date", "DD-MM-YYYY"),
    opt("Contract End Date", "DD-MM-YYYY"),
    opt("Stipend Amount", "Number. Interns and apprentices only"),
    opt("Remarks", "Free text"),
    opt("Permanent Address", "Free text", "", "Address"),
    opt("Aadhaar Number", "12 digits, column formatted as Text", "123412341234", "Aadhaar, Aadhar"),
    opt("PAN Number", "5 letters, 4 digits, 1 letter", "ABCDE1234F", "PAN, PAN No"),
    opt("Father's / Spouse Name", "Name", "Kumar R"),
    opt("Relation", "Father / Mother / Spouse ...", "Father"),
    opt("Emergency Contact Number", "10 digits", "9876500000", "Emergency Contact"),
    opt("Blood Group", "A+, B-, O+, AB+ ...", "O+"),
    opt("Insurance", "Yes / No", "Yes"),
    opt("Geographic Location", "Free text", "", "Geo"),
    opt("Client", "Site client, if any"),
    opt("Client Branch", "Site client branch, if any"),
    opt("Reporting Manager ID", "Employee ID of the person's manager", "STEMP0266", "Manager ID, Reporting Manager Code"),
    opt("Date of Leaving", "DD-MM-YYYY, for people who have left", "", "DOL, Relieving Date"),
    opt("Work Email", "Office email; used for notifications", "arun@staunchtec.com", "Official Email, Office Email"),
    opt("Attendance Exempt", "Yes = left out of attendance processing", "No"),
    opt("Payroll Exempt", "Yes = left out of payroll runs and statutory files", "No"),
    opt("Approval Exempt", "Yes = own leave and requests are approved automatically", "No"),
  ],
  notes: [
    "Everyone on the Relieved Employees sheet is imported as Inactive.",
    "If the same ID is on two sheets, Employee Master wins over NATS, then Staff & Internship, then Relieved.",
    "A value that cannot be read (e.g. a 9-digit mobile) is skipped with a warning in the preview; the rest of the row still imports.",
  ],
};

export const HOLIDAY_FORMAT = {
  title: "Holidays",
  summary: "One row per holiday: Date, Holiday Name and an optional Location.",
  facts: [
    ["File", XLSX],
    ["Sheet", "The first sheet. Row 1 holds the headings, data starts on row 2."],
    ["Duplicates", "A date already on the calendar for the same location is skipped, not changed."],
  ],
  columns: [
    req("Date", "DD-MM-YYYY, DD/MM/YYYY, YYYY-MM-DD, 26 Jan 2027 or an Excel date", "26-01-2027"),
    req("Holiday Name", "Up to 150 characters", "Republic Day", "Name, Holiday"),
    opt("Location", "Blank or All = every location. Otherwise a work location name exactly as in Organisation > Locations", "Chennai", "Work Location"),
  ],
  notes: ["For a holiday at two locations, add two rows with the same date."],
};

const ATTENDANCE_COMMON_FACTS = [
  ["File", XLSX],
  ["Sheet", "The first sheet that has an Employee ID or Employee Name heading within its first 15 rows."],
  ["Matching", "Employee ID first, then the name. Rows that match nobody or several people wait for your choice in the preview."],
];

const EMPLOYEE_COLUMNS = [
  req("Employee ID", "At least one of Employee ID / Employee Name is needed", "STEMP0101", "Emp ID, Emp Code, Employee Code, ID"),
  opt("Employee Name", "Used when the ID is blank or wrong", "Arun Kumar", "Name, Emp Name, Staff Name"),
];

export const ATTENDANCE_FORMATS = {
  daily: {
    title: "Daily corrections",
    summary: "One row per employee per day to correct. Date, In Time and Out Time columns are required.",
    facts: [...ATTENDANCE_COMMON_FACTS, ["Month", "Every date must fall in the month chosen above."]],
    columns: [
      ...EMPLOYEE_COLUMNS,
      req("Date", "DD-MM-YYYY or an Excel date", "05-11-2026", "Work Date, Attendance Date"),
      req("In Time", "HH:MM (24 h) or 9:30 AM. May be blank to keep the biometric in-time", "09:30", "In, Punch In, Check In"),
      req("Out Time", "Same as In Time. Must be after In Time on the same day", "18:45", "Out, Punch Out, Check Out"),
      opt("Reason", "Free text, recommended", "Biometric not working", "Remarks, Comment, Note"),
    ],
    notes: [
      "The In Time and Out Time columns must exist, but one of the two cells in a row may be blank.",
      "Overnight shifts (out after midnight) are not supported.",
    ],
  },
  muster: {
    title: "Monthly muster",
    summary: "One row per employee, one column per day of the month holding a day code.",
    facts: [
      ...ATTENDANCE_COMMON_FACTS,
      ["Day columns", "Headed 1, 2, ... 31 (or 1-Mon, or the actual dates of the month). A weekday row under the headings is ignored."],
    ],
    columns: [
      ...EMPLOYEE_COLUMNS,
      req("1 ... 31", "P present, A absent, HD half day, WO week off, H holiday, OD on duty, or a leave code (CL, SL ...). HD/CL = half day + half leave", "P"),
    ],
    notes: [
      "A blank cell leaves that day as it is.",
      "Leave codes must match the leave types set up in Settings > Leave.",
    ],
  },
  "site-monthly": {
    title: "Site monthly days present",
    summary: "One row per site employee with the month's totals. Days Present is required.",
    facts: [
      ...ATTENDANCE_COMMON_FACTS,
      ["Who", "Site pay groups only. Chennai HO staff come from biometric attendance and are not listed."],
    ],
    columns: [
      ...EMPLOYEE_COLUMNS,
      req("Days Present", "Number, may have .5", "26", "Present Days, Days Worked"),
      opt("OT Days", "Number. Blank keeps the current value", "2", "Overtime Days"),
      opt("OT Hours", "Number. Blank keeps the current value", "12", "Overtime Hours, OT Hrs"),
      opt("LOP Days", "Number. Blank keeps the current value", "1", "LOP, Loss of Pay Days"),
      opt("Pay Group", "For reference only, not read", "MCBS"),
    ],
    notes: ["The values become the employee's payroll inputs for the month. Locked inputs are not changed."],
  },
};

export const VARIABLE_INPUTS_FORMAT = {
  title: "Variable inputs",
  summary: "One row per employee in this run. Employee Code, Pay Period and Days Present are required.",
  facts: [
    ["File", XLSX],
    ["Sheet", "The first sheet. Row 1 holds the headings, data starts on row 2."],
    ["Headings", "Spelled exactly as below (they are case-sensitive). Start from the template, it is pre-filled with this run's employees."],
    ["After upload", "The inputs are saved, then press Calculate on the run."],
  ],
  columns: [
    req("Employee Code", "An active employee in this run's scope", "STEMP0101"),
    opt("Employee Name", "For reference", "Arun Kumar"),
    req("Pay Period", "YYYY-MM, must be this run's month", "2026-11"),
    req("Days Present", "Number", "26"),
    opt("LOP Days", "Number, blank = 0", "1"),
    opt("Overtime Hours", "Number, blank = 0", "4"),
    opt("Bonus Amount", "Rupees, blank = 0", "2000"),
    opt("Bonus Reason", "Required when Bonus Amount is more than 0", "Diwali bonus"),
    opt("Ad-hoc Deduction Amount", "Rupees, blank = 0", "500"),
    opt("Ad-hoc Deduction Reason", "Required when the deduction is more than 0", "Uniform"),
    opt("Remarks", "Free text"),
  ],
  notes: ["An Employee Code may appear only once in the file."],
};

export const FINAL_SHEET_FORMAT = {
  title: "Final payroll sheet",
  summary: "Results calculated outside the system, one row per employee. Employee Code, Pay Period and Net Pay are required.",
  facts: [
    ["File", XLSX],
    ["Sheet", "The first sheet. Row 1 holds the headings, data starts on row 2."],
    ["Headings", "Spelled exactly as below. Component columns use the salary component code (e.g. BASIC, HRA, PF)."],
    ["Effect", "Replaces the run's results; the calculation engine is skipped for this run."],
  ],
  columns: [
    req("Employee Code", "An active employee in this run's scope", "STEMP0101"),
    opt("Employee Name", "For reference", "Arun Kumar"),
    req("Pay Period", "YYYY-MM, must be this run's month", "2026-11"),
    opt("Gross Earnings", "Rupees. If blank it is worked out from Net Pay + Total Deductions", "32000"),
    opt("Total Deductions", "Rupees. If blank it is worked out from Gross - Net", "3800"),
    req("Net Pay", "Rupees. Must equal Gross - Deductions when both are given", "28200"),
    opt("<component code>", "One column per salary component, amount in rupees", "BASIC = 16000"),
    opt("Remarks", "Free text"),
  ],
};

const sheetSpec = (name, meta, columns) => ({ name, meta, columns });
const col = (letter, name, format) => ({ col: letter, name, format });
const CHECK = "Read only to compare with the system's own result";

export const PAYROLL_WORKBOOK_FORMAT = {
  title: "Monthly payroll workbook",
  summary: "Your existing monthly salary workbook, one sheet per pay group. Columns are read by position (letter).",
  facts: [
    ["File", XLSX],
    ["Sheets", "Found by name. A month before the name is allowed: 'Oct Chn Salary', 'Nov-2026 Tuticorin'. Missing sheets are skipped with a warning."],
    ["Data rows", "Only rows with a number (serial no.) in column A are read, so repeated heading rows are fine."],
    ["Layout", "Keep the column order of the current salary sheets. Formulas are read too: a PF formula means PF applies."],
    ["Result", "Pay profiles and the month's inputs are saved, and one Draft run is created per pay group."],
  ],
  sheets: [
    sheetSpec("Chn Salary", "Chennai HO · headings row 1 · data from row 2", [
      col("B", "Employee ID", "Matched first"), col("C", "Name", "Used when the ID does not match"),
      col("F", "Monthly salary", "Fixed monthly gross"), col("G", "ESI", "Yes / No"), col("H", "PF", "Yes / No"),
      col("X", "Standard days", "30"), col("Z", "LOP days", "Number"), col("AA", "OT days", "Number"),
      col("AH", "Other payment", "Rupees, added to earnings"), col("AI", "Gross", CHECK),
      col("AJ", "PF", "A MIN(...*12%, cap) formula sets the employee's PF cap"),
      col("AL", "Other advance", "Rupees, deducted"), col("AN", "Net pay", CHECK),
    ]),
    sheetSpec("Tuticorin", "Tuticorin · headings row 3 · data from row 5 · no ID column", [
      col("B", "Name", "Matched by name"), col("D", "Per day salary", "Includes the group's per-day allowance"),
      col("E", "Present days", "Number"), col("F", "Earned wage", CHECK),
      col("G", "PF", "A formula here means PF applies"), col("J", "Supervisor allowance", "Rupees"),
      col("K", "Net pay", CHECK),
    ]),
    sheetSpec("HARI", "KKNPP HARI · headings row 3 · data from row 4", [
      col("B", "Employee ID", "Matched first"), col("C", "Name", ""), col("F", "Skill level", "Skilled / Semi-skilled ..."),
      col("G", "Daily wage", "Rupees"), col("I", "PF", "Yes / No"), col("J", "ESI", "Yes / No"),
      col("V", "OT hours", "Number"), col("Y", "Present days", "Number"), col("AF", "Wage arrear", "Rupees"),
      col("AE, AG, AH", "Gross parts", CHECK), col("AI", "PF", CHECK), col("AL", "Net pay", CHECK),
    ]),
    sheetSpec("MCBS", "MCBS · headings row 2 · data from row 3", [
      col("B", "Name", ""), col("C", "Employee ID", "Matched first"), col("D", "Daily wage", "Rupees"),
      col("E", "Skill level", ""), col("H", "Present days", "Number"),
      col("I", "Amount", "A typed number (not a formula) = fixed monthly amount"), col("L", "OT hours", "Number"),
      col("O", "Special allowance", "Rupees"), col("P", "Excess wage deduction", "Rupees"), col("Q", "Gross", CHECK),
      col("S", "PF", "A formula here means PF applies"), col("T", "Loan", "Rupees, deducted"), col("V", "Net pay", CHECK),
    ]),
    sheetSpec("CCTV", "CCTV · headings row 2 · data from row 3", [
      col("B", "Name", ""), col("C", "Employee ID", "Matched first"), col("D", "Daily wage", "Rupees"),
      col("E", "Skill level", ""), col("F", "Present days", "Number"),
      col("G", "Amount", "A typed number = fixed monthly amount"), col("J", "OT hours", "Number"),
      col("N", "Total", "A '+500' at the end of its formula is saved as a manual adjustment"),
      col("O", "Special allowance", "Rupees"), col("P", "Gross", CHECK), col("R", "PF", "A formula here means PF applies"),
      col("S", "Loan", "Rupees, deducted"), col("U", "Net pay", CHECK),
    ]),
    sheetSpec("ESFAS", "ESFAS · headings row 2 · data from row 3", [
      col("B", "Name", ""), col("C", "Employee ID", "Matched first"), col("D", "Daily wage", "Rupees"),
      col("E", "Skill level", ""), col("F", "Present days", "Number"),
      col("G", "Amount", "A typed number = fixed monthly amount"), col("J", "OT hours", "Number"),
      col("O", "Paid leave", "Rupees"), col("P", "Gross", CHECK), col("S", "PF", "A formula here means PF applies"),
      col("T", "Loan", "Rupees, deducted"), col("V", "Net pay", CHECK),
    ]),
    sheetSpec("BhavNagar", "Bhavnagar · headings row 3 · data from row 4", [
      col("B", "Employee ID", "Matched first"), col("C", "Name", ""), col("F", "Skill level", ""),
      col("G", "Daily wage", "Rupees"), col("J", "LOP days", "Number"), col("K", "Present days", "Number"),
      col("P", "Gross", CHECK), col("V", "PF", "A formula here means PF applies"),
      col("X", "ESI", "A formula here means ESI applies"),
      col("AB", "Net pay", "Checked; a '+amount' at the end of its formula is saved as an adjustment"),
    ]),
  ],
  notes: [
    "Rows are matched to employees by ID, then by name. Unclear rows wait for your choice in the preview.",
    "Gross, PF and Net columns are not imported; the preview shows where the system's result differs from the sheet.",
  ],
};

const GO_LIVE_FACTS = [
  ["File", `${XLSX}, up to 10 MB`],
  ["Sheet", "The first sheet. Headings in one of the first 5 rows, data below; column order does not matter."],
  ["Matching", "By Employee ID. Import the employee master first."],
  ["Re-upload", "Rows that match what is saved show as Unchanged, so the same file can be uploaded again."],
];

export const PAY_PROFILE_FORMAT = {
  title: "Pay profiles",
  summary: "One row per employee: pay group, effective date and the pay figures the group uses.",
  facts: GO_LIVE_FACTS,
  columns: [
    req("Employee ID", "Must already exist", "STEMP0101", "Emp ID, Emp Code"),
    opt("Employee Name", "For reference only, not read", "Arun Kumar"),
    req("Pay Group", "Pay group code, e.g. CHENNAI_HO, TUTICORIN, KKNPP_HARI, MCBS, CCTV, ESFAS, BHAVNAGAR. Blank = row skipped", "CHENNAI_HO"),
    req("Effective From", "DD-MM-YYYY. Not before the employee's current profile date", "01-12-2026"),
    opt("Monthly Salary", "Monthly salary groups", "30000"),
    opt("Day Wage", "Day-wage groups (site staff)", "700", "Daily Wage"),
    opt("Skill Level", "As the group's lookup tables expect", "Skilled"),
    opt("PF Applicable", "Yes / No / Default (blank = employee record, then group)", "Yes"),
    opt("ESI Applicable", "Yes / No / Default", "Default"),
    opt("PF Cap", "Monthly cap on employee PF, rupees", "1800"),
    opt("Fixed Monthly Amount", "Paid instead of day wage x days (e.g. ESFAS engineers)"),
  ],
  notes: [
    "A changed row saves a new profile from Effective From; the previous profile ends the day before. History is kept.",
    "The template lists every current profile, then active employees who have none (with blank cells to fill).",
  ],
};

export const OPENING_YTD_FORMAT = {
  title: "Opening salary and TDS",
  summary: "For the financial year the system goes live: gross salary paid and TDS deducted before it, per employee.",
  facts: GO_LIVE_FACTS,
  columns: [
    req("Employee ID", "Must already exist", "STEMP0101", "Emp ID, Emp Code"),
    opt("Employee Name", "For reference only, not read", "Arun Kumar"),
    req("Financial Year", "April to March, like 2026-27", "2026-27", "FY"),
    req("Paid Up To", "Last month paid outside this system, YYYY-MM. This system's payroll starts the month after", "2026-11"),
    opt("Gross Salary Paid", "Total gross from April up to that month, rupees. Both amounts blank = row skipped", "240000"),
    opt("TDS Deducted", "Total income tax deducted in the same months", "12000", "TDS"),
    opt("Tax Regime", "New or Old. Blank keeps the current choice (New if none)", "New", "Regime"),
  ],
  notes: [
    "The monthly TDS counts these as already paid, so the rest of the year's tax is spread over the remaining months.",
    "Approved runs inside the opening months are ignored for TDS; the opening figures replace them.",
    "Payslip year-to-date totals show only runs made in this system.",
  ],
};

export const LEAVE_OPENING_FORMAT = {
  title: "Opening leave balances",
  summary: "One row per employee and one column per paid leave type: the days the employee has left today.",
  facts: GO_LIVE_FACTS,
  columns: [
    req("Employee ID", "Must already exist", "STEMP0101", "Emp ID, Emp Code"),
    opt("Employee Name", "For reference only, not read", "Arun Kumar"),
    opt("CL Balance / SL Balance / EL Balance", "Days left today; half days as .5. Blank = leave that type alone", "4.5", "CL, Casual Leave, ..."),
  ],
  notes: [
    "The template comes filled with today's balances. Change only the cells that are wrong.",
    "On upload this year's credits up to today are added first, then the difference is posted as an adjustment.",
    "Casual Leave for staff under 1 year is only the current month's credit and cannot be set here.",
  ],
};
