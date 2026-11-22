import React, { forwardRef } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import styles from "./Toolbar.module.css";
import { cx, renderIcon } from "./utils";

/**
 * Row above a table: filters on the left, actions on the right; wraps on small screens.
 * children: left side (SearchInput, FilterChip, Select ...); actions: right side.
 * inset: padding + bottom border, for use as the first child of <Card padding="none">.
 * Also exported as FilterBar.
 */
const Toolbar = ({ children, actions, inset = false, className }) => (
  <div className={cx(styles.toolbar, inset && styles.inset, className)}>
    <div className={styles.left}>{children}</div>
    {actions && <div className={styles.right}>{actions}</div>}
  </div>
);

/**
 * Search box with a leading icon and a clear button.
 * value; onChange(value, event) - receives the string first; placeholder;
 * size: sm | md; width: CSS width (default 280px); aria-label defaults to placeholder.
 */
export const SearchInput = forwardRef(function SearchInput(
  { value = "", onChange, placeholder = "Search", size = "md", width, className, onKeyDown, ...rest },
  ref
) {
  return (
    <div className={cx(styles.search, size === "sm" && styles.sm, className)} style={width ? { width } : undefined}>
      <Search className={styles.searchIcon} aria-hidden="true" />
      <input
        ref={ref}
        type="search"
        className={styles.searchInput}
        value={value}
        placeholder={placeholder}
        aria-label={rest["aria-label"] || placeholder}
        onChange={(e) => onChange?.(e.target.value, e)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && value) onChange?.("", e);
          onKeyDown?.(e);
        }}
        {...rest}
      />
      {value && (
        <button type="button" className={styles.clear} onClick={() => onChange?.("")} aria-label="Clear search">
          <X className={styles.clearIcon} aria-hidden="true" />
        </button>
      )}
    </div>
  );
});

/**
 * Filter button ("Status", "Department ▾"). Opens your own popover/menu via onClick.
 * active: highlighted when the filter is applied; count: number badge; icon: leading icon;
 * caret: show the chevron (default true).
 */
export const FilterChip = forwardRef(function FilterChip(
  { label, icon, active = false, count, caret = true, className, children, ...rest },
  ref
) {
  return (
    <button ref={ref} type="button" className={cx(styles.chip, active && styles.chipActive, className)} {...rest}>
      {renderIcon(icon, { className: styles.chipIcon })}
      <span>{label ?? children}</span>
      {count > 0 && <span className={styles.chipCount}>{count}</span>}
      {caret && <ChevronDown className={styles.chipIcon} aria-hidden="true" />}
    </button>
  );
});

export const FilterBar = Toolbar;

export default Toolbar;
