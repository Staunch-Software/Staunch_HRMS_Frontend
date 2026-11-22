// Layout helpers for forms and filter bars built on the ui kit.
//   <FormGrid> - 2 columns on desktop, 1 on mobile (columns={3}: 3 / 2 / 1); <FullRow> spans all columns.
//   <StickyActions> - action bar that sticks to the bottom of the scroll area while its
//     parent is on screen (put it last inside the form / section it belongs to).
//   <FilterSelect> - FilterChip that opens a searchable Select; value "" = no filter.
import React from "react";
import styles from "./FormLayout.module.css";
import Dropdown from "../../ui/Dropdown";
import Select from "../../ui/Select";
import { FilterChip } from "../../ui/Toolbar";
import { cx } from "../../ui/utils";

export const FormGrid = ({ columns = 2, className, children }) => (
  <div className={cx(styles.grid, columns === 3 && styles.grid3, columns === 1 && styles.grid1, className)}>
    {children}
  </div>
);

export const FullRow = ({ className, children }) => <div className={cx(styles.full, className)}>{children}</div>;

export const StickyActions = ({ start, className, children }) => (
  <div className={cx(styles.sticky, className)}>
    {start && <div className={styles.stickyStart}>{start}</div>}
    <div className={styles.stickyEnd}>{children}</div>
  </div>
);

export const FilterSelect = ({ label, icon, value, options = [], onChange, placeholder, width = 280 }) => {
  const selected = options.find((option) => option.value === value);
  const active = value !== "" && value !== null && value !== undefined;
  return (
    <Dropdown
      align="start"
      width={width}
      trigger={
        <FilterChip icon={icon} active={active} label={active && selected ? `${label}: ${selected.label}` : label} />
      }
    >
      {(close) => (
        <Select
          options={options}
          value={active ? value : null}
          placeholder={placeholder || `All (${label.toLowerCase()})`}
          isClearable
          autoFocus
          defaultMenuIsOpen
          size="sm"
          aria-label={label}
          onChange={(next) => {
            onChange(next ?? "");
            close();
          }}
        />
      )}
    </Dropdown>
  );
};
