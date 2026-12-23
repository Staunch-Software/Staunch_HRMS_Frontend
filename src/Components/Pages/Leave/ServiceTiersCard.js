// ServiceTiersCard.js - service tiers and joining cut-off for "Monthly by length of service" leave types.
import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button, Card, FormField, IconButton, NumberInput, Toggle } from "../../../ui";
import { CUTOFF_ERROR, TIERS_ERROR } from "./leaveTypeForm";
import styles from "./LeaveTypes.module.css";

const NEW_TIER = { min_service_months: "", days_per_month: "", carry_forward: false, carry_forward_limit: "" };

const ServiceTiersCard = ({ tiers, cutoffDay, error, onTiersChange, onCutoffChange }) => {
  const update = (index, key, value) => onTiersChange(tiers.map((t, i) => (i === index ? { ...t, [key]: value } : t)));
  const remove = (index) => onTiersChange(tiers.filter((_, i) => i !== index));

  return (
    <Card
      title="Credit by length of service"
      subtitle="Credited on the 1st of every month. Service is the completed months since the date of joining on the first day of the month."
    >
      <p className={styles.helper}>
        Company rule for Casual Leave: less than 1 year of service gets 1 day a month with no carry forward (unused days
        lapse at the end of that month); 1 year or more gets 2 days a month, and only these employees carry unused days
        forward, month to month and into the next leave year. An employee who completes 12 months during a month moves to
        2 a month from the next month. Leave beyond the balance is Loss of Pay.
      </p>
      <div className={styles.tierTableWrap}>
        <table className={styles.tierTable}>
          <thead>
            <tr>
              <th scope="col">From months of service</th>
              <th scope="col">Days per month</th>
              <th scope="col">Carry forward</th>
              <th scope="col">Carry-forward limit (days)</th>
              <th scope="col"><span className="sr-only">Remove</span></th>
            </tr>
          </thead>
          <tbody>
            {tiers.map((tier, index) => (
              <tr key={index}>
                <td data-field="Months of service">
                  <NumberInput aria-label={`Tier ${index + 1} from months of service`} min="0" step="1" size="sm"
                    value={tier.min_service_months} onChange={(e) => update(index, "min_service_months", e.target.value)} />
                </td>
                <td data-field="Days per month">
                  <NumberInput aria-label={`Tier ${index + 1} days per month`} min="0" step="0.5" size="sm"
                    value={tier.days_per_month} onChange={(e) => update(index, "days_per_month", e.target.value)} />
                </td>
                <td data-field="Carry forward">
                  <Toggle checked={!!tier.carry_forward} onChange={(checked) => update(index, "carry_forward", checked)}
                    label={tier.carry_forward ? "Carries forward" : "Lapses monthly"} size="sm" />
                </td>
                <td data-field="Carry-forward limit (days)">
                  <NumberInput aria-label={`Tier ${index + 1} carry-forward limit`} min="0" step="0.5" size="sm"
                    value={tier.carry_forward ? tier.carry_forward_limit : ""} disabled={!tier.carry_forward}
                    placeholder={tier.carry_forward ? "No limit" : "-"}
                    onChange={(e) => update(index, "carry_forward_limit", e.target.value)} />
                </td>
                <td className={styles.tierRemove}>
                  <IconButton icon={Trash2} label={`Remove tier ${index + 1}`} size="sm" variant="danger"
                    disabled={tiers.length === 1} onClick={() => remove(index)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {error === TIERS_ERROR && <p className={styles.error} role="alert">{error}</p>}
      <div className={styles.tierFooter}>
        <Button size="sm" iconLeft={Plus} onClick={() => onTiersChange([...tiers, NEW_TIER])}>Add tier</Button>
        <FormField label="Joining cut-off day" className={styles.cutoffField} error={error === CUTOFF_ERROR ? error : undefined}
          help="A joiner gets the joining month's credit only when joined on or before this day of the month.">
          <NumberInput min="1" max="31" step="1" size="sm" value={cutoffDay} onChange={(e) => onCutoffChange(e.target.value)}
            className={styles.cutoff} />
        </FormField>
      </div>
    </Card>
  );
};

export default ServiceTiersCard;
