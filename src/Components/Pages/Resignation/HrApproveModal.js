// HR approval of a resignation: confirmed last working day and notice period can be set while approving.
import React, { useState } from "react";
import styles from "../../Resignation/Resignation.module.css";
import { DateInput, FormField, NumberInput, formatDate } from "../../../ui";
import RemarksModal from "../../Resignation/RemarksModal";
import { FormGrid } from "../../Shared/FormLayout";
import { resignationApiService } from "../../../services/resignationApiService";

const HrApproveModal = ({ resignation: r, onDone, onClose }) => {
  const [lastDay, setLastDay] = useState(r.confirmed_last_working_day || r.proposed_last_working_day || "");
  const [days, setDays] = useState(r.notice_period_days ?? "");
  const [start, setStart] = useState(r.notice_start_date || "");
  const [tried, setTried] = useState(false);

  const noticeInvalid = days !== "" && (!Number.isInteger(Number(days)) || Number(days) < 0 || Number(days) > 365);
  const invalid = !lastDay || noticeInvalid;

  const confirm = async (remarks) => {
    setTried(true);
    if (invalid) throw new Error("Check the highlighted fields.");
    const updated = await resignationApiService.hr.approve(r.id, {
      remarks: remarks || null,
      confirmed_last_working_day: lastDay,
      notice_period_days: days === "" ? null : Number(days),
      notice_start_date: start || null,
    });
    onDone(updated);
  };

  return (
    <RemarksModal size="md" title="Approve this resignation?" subtitle={`${r.employee.name} (${r.employee.code}) · ${r.request_no}`}
      intro="After approval the exit process starts: checklist, notice period, final settlement and letters."
      confirmLabel="Approve resignation" onConfirm={confirm} onClose={onClose}>
      <div className={styles.body}>
        <FormGrid>
          <FormField label="Confirmed last working day" required
            help={`Employee proposed ${formatDate(r.proposed_last_working_day)}.`}
            error={tried && !lastDay ? "Enter the last working day" : undefined}>
            <DateInput value={lastDay} onChange={(e) => setLastDay(e.target.value)} />
          </FormField>
          <FormField label="Notice period (days)" optional help="Leave empty for the default notice days."
            error={tried && noticeInvalid ? "Enter 0 to 365 days" : undefined}>
            <NumberInput min={0} max={365} value={days} onChange={(e) => setDays(e.target.value)} />
          </FormField>
          <FormField label="Notice start date" optional help="Defaults to the resignation date.">
            <DateInput value={start} onChange={(e) => setStart(e.target.value)} />
          </FormField>
        </FormGrid>
      </div>
    </RemarksModal>
  );
};

export default HrApproveModal;
