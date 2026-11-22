// What is left of this month's permission allowance (Apply Permission side card).
import React from "react";
import cards from "./PortalCards.module.css";
import Card from "../../ui/Card";
import ProgressRing from "../../ui/ProgressRing";
import KeyValue from "../../ui/KeyValue";
import Skeleton from "../../ui/Skeleton";

const PermissionAllowanceCard = ({ allowance, rules }) => {
  const percent = allowance && allowance.monthly_minutes > 0
    ? Math.max(0, Math.min(100, (allowance.remaining_minutes / allowance.monthly_minutes) * 100))
    : null;

  return (
    <Card title="Your allowance" subtitle={allowance ? allowance.month : "This month"}>
      {!allowance && !rules && <Skeleton lines={3} />}
      {allowance && (
        <div className={cards.balanceTop}>
          <div>
            <div className={cards.balanceValue}>
              {allowance.remaining_minutes}
              <span className={cards.balanceUnit}>of {allowance.monthly_minutes} min left</span>
            </div>
            <div className={cards.balanceFoot}>
              {allowance.remaining_count} of {allowance.max_per_month} permissions left
            </div>
          </div>
          {percent !== null && <ProgressRing value={percent} size={56} thickness={6} tone="primary" title={`${Math.round(percent)}% left`} />}
        </div>
      )}
      {rules && (
        <div className={allowance ? `${cards.breakdown} ${cards.spaced}` : undefined}>
          <KeyValue
            layout="inline"
            items={[
              { label: "Per month", value: `${rules.permission_max_per_month} permissions` },
              { label: "Minutes per month", value: rules.permission_monthly_minutes },
              { label: "Longest permission", value: `${rules.permission_max_minutes_each} min` },
            ]}
          />
        </div>
      )}
    </Card>
  );
};

export default PermissionAllowanceCard;
