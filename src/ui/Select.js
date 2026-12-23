import React, { forwardRef, useMemo } from "react";
import ReactSelect from "react-select";

const buildStyles = (size, invalid) => ({
  control: (base, state) => ({
    ...base,
    minHeight: size === "sm" ? "var(--control-h-sm)" : "var(--control-h-md)",
    borderRadius: "var(--radius-control)",
    borderColor: invalid ? "var(--danger)" : state.isFocused ? "var(--focus)" : "var(--border-strong)",
    boxShadow: state.isFocused ? (invalid ? "var(--ring-danger)" : "var(--ring)") : "none",
    backgroundColor: state.isDisabled ? "var(--surface-2)" : "var(--surface)",
    fontSize: size === "sm" ? 13 : 14,
    cursor: "pointer",
    "&:hover": { borderColor: invalid ? "var(--danger)" : state.isFocused ? "var(--focus)" : "#ada382" },
  }),
  valueContainer: (base) => ({ ...base, padding: size === "sm" ? "0 8px" : "2px 10px" }),
  placeholder: (base) => ({ ...base, color: "var(--muted)" }),
  singleValue: (base) => ({ ...base, color: "var(--text)" }),
  input: (base) => ({ ...base, color: "var(--text)", margin: 0 }),
  indicatorSeparator: () => ({ display: "none" }),
  dropdownIndicator: (base, state) => ({
    ...base,
    padding: size === "sm" ? 6 : 8,
    color: "var(--muted)",
    transform: state.selectProps.menuIsOpen ? "rotate(180deg)" : "none",
    transition: "transform 0.15s",
    "&:hover": { color: "var(--text-2)" },
  }),
  clearIndicator: (base) => ({ ...base, padding: 6, color: "var(--muted)", "&:hover": { color: "var(--danger)" } }),
  menu: (base) => ({
    ...base,
    marginTop: 6,
    borderRadius: 16,
    border: "1px solid var(--border)",
    boxShadow: "var(--shadow-pop)",
    overflow: "hidden",
    zIndex: 1200,
  }),
  menuPortal: (base) => ({ ...base, zIndex: "var(--z-dropdown)" }),
  menuList: (base) => ({ ...base, padding: 6 }),
  option: (base, state) => ({
    ...base,
    borderRadius: 10,
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "10px 12px",
    overflowWrap: "anywhere",
    fontSize: 14,
    cursor: state.isDisabled ? "default" : "pointer",
    color: state.isDisabled ? "var(--muted)" : "var(--text)",
    fontWeight: state.isSelected ? 650 : 450,
    "&::after": state.isSelected ? { content: '"✓"', marginLeft: "auto" } : {},
    boxShadow: state.isFocused ? "inset 0 0 0 1px var(--sun)" : "none",
    backgroundColor: state.isSelected ? "var(--primary-soft)" : state.isFocused ? "var(--surface-hover)" : "transparent",
    "&:active": { backgroundColor: "var(--primary-soft-2)" },
  }),
  multiValue: (base) => ({ ...base, borderRadius: 9, backgroundColor: "var(--primary-soft)" }),
  multiValueLabel: (base) => ({ ...base, color: "var(--primary)", fontSize: 12, fontWeight: 500 }),
  multiValueRemove: (base) => ({
    ...base,
    color: "var(--primary)",
    borderRadius: 6,
    "&:hover": { backgroundColor: "var(--primary-soft-2)", color: "var(--primary-hover)" },
  }),
  noOptionsMessage: (base) => ({ ...base, fontSize: 13, color: "var(--text-2)" }),
});

const flatten = (options) => options.flatMap((opt) => (opt && Array.isArray(opt.options) ? opt.options : [opt]));
const isOptionObject = (v) => v !== null && typeof v === "object" && "value" in v;

/**
 * Styled react-select. Works with plain values:
 *   <Select options={[{ value: 1, label: "HR" }]} value={deptId} onChange={(id, option) => ...} />
 * value: the option's value (or an array of values when isMulti); an option object also works.
 * onChange(value, option): value is the plain value (array for isMulti, null when cleared).
 * size: sm | md; invalid: red border; id: becomes react-select's inputId (FormField sets it).
 * Every other react-select prop passes through (isMulti, isClearable, isSearchable,
 * isDisabled, isLoading, placeholder, formatOptionLabel, filterOption, ...). The menu is
 * portalled to <body> by default so it is never clipped by cards, tables or modals.
 */
const Select = forwardRef(function Select(
  { options = [], value, onChange, isMulti = false, size = "md", invalid = false, id, inputId, menuPortal = true, styles, ...rest },
  ref
) {
  const flat = useMemo(() => flatten(options), [options]);
  const selected = useMemo(() => {
    const find = (v) => (isOptionObject(v) ? v : flat.find((opt) => opt.value === v) || null);
    if (isMulti) return (Array.isArray(value) ? value : []).map(find).filter(Boolean);
    return value === undefined ? undefined : value === null || value === "" ? null : find(value);
  }, [flat, value, isMulti]);
  const baseStyles = useMemo(() => buildStyles(size, invalid), [size, invalid]);

  const handleChange = (option, meta) => {
    if (!onChange) return;
    if (isMulti) onChange((option || []).map((o) => o.value), option || [], meta);
    else onChange(option ? option.value : null, option, meta);
  };

  return (
    <ReactSelect
      ref={ref}
      inputId={inputId || id}
      options={options}
      value={selected}
      onChange={handleChange}
      isMulti={isMulti}
      styles={styles ? { ...baseStyles, ...styles } : baseStyles}
      menuPortalTarget={menuPortal && typeof document !== "undefined" ? document.body : undefined}
      menuPlacement="auto"
      aria-invalid={invalid || undefined}
      classNamePrefix="ui-select"
      {...rest}
    />
  );
});

Select.uiField = true;

export default Select;
