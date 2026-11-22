const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;

export const CALCULATED_STATUSES = ["Calculated", "PendingApproval", "Approved", "Paid"];
export const EDITABLE_STATUSES = ["Draft", "Calculated", "Failed"];

export const buildBlockingIssues = (lineItems) => {
  const issues = [];
  lineItems.forEach((li) => {
    const snapshot = li.employeeSnapshot || {};
    const name = snapshot.name || `Employee #${li.employeeId}`;

    if (snapshot.status && snapshot.status !== "Active") {
      issues.push(`${name}: employee status is '${snapshot.status}', not Active.`);
    }
    if (Number(li.netPay) <= 0) {
      issues.push(`${name}: net pay is ${Number(li.netPay).toFixed(2)} (must be greater than 0).`);
    }
    // Snapshots carry only account_hash + account_number_masked, never the full number.
    if (!snapshot.account_hash || !snapshot.ifsc_code) {
      issues.push(`${name}: missing bank account number or IFSC code.`);
    } else if (!IFSC_REGEX.test(snapshot.ifsc_code)) {
      issues.push(`${name}: IFSC code '${snapshot.ifsc_code}' is not a valid format.`);
    }
  });
  return issues;
};

export const buildDuplicateAccountWarnings = (lineItems) => {
  const byAccount = {};
  lineItems.forEach((li) => {
    const hash = li.employeeSnapshot && li.employeeSnapshot.account_hash;
    if (!hash) return;
    const name = li.employeeSnapshot.name || `Employee #${li.employeeId}`;
    byAccount[hash] = byAccount[hash] || { masked: li.employeeSnapshot.account_number_masked, names: [] };
    byAccount[hash].names.push(name);
  });
  return Object.values(byAccount)
    .filter(({ names }) => names.length > 1)
    .map(({ masked, names }) => `Account number ${masked} is shared by: ${names.join(", ")}.`);
};

export const isTdsEntry = (entry) => entry.component_code === "TDS" || entry.statutory_tag === "TDS";

// TDS is not summarised on the run, so add it up from each line item's breakdown.
export const summariseTds = (lineItems) => {
  let total = 0;
  let employees = 0;
  lineItems.forEach((li) => {
    const tds = (li.computationBreakdown || [])
      .filter(isTdsEntry)
      .reduce((sum, e) => sum + Number(e.resolved_amount || 0), 0);
    total += tds;
    if (tds > 0) employees += 1;
  });
  return { total, employees };
};

// The "_PAY_GROUP" meta entry (pay group code + formula definition version), if any line has one.
export const payGroupMeta = (lineItems) => {
  for (const li of lineItems) {
    const meta = (li.computationBreakdown || []).find((e) => e.component_code === "_PAY_GROUP");
    if (meta) return { code: meta.formula_or_value, version: meta.definition_version };
  }
  return null;
};
