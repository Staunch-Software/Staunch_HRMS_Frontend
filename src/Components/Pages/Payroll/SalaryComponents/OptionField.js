// FormField + Select bound to one form key; clearing stores "".
// allOptions: list used to show the saved value when `options` is a filtered subset.
import React from "react";
import { FormField, Select } from "../../../../ui";

const OptionField = ({
  name,
  label,
  options,
  allOptions,
  form,
  errors,
  onField,
  required = true,
  help,
  placeholder,
  isClearable = true,
}) => (
  <FormField label={label} required={required} error={errors[name]} help={help}>
    <Select
      id={name}
      name={name}
      options={options}
      value={allOptions ? allOptions.find((o) => o.value === form[name]) || null : form[name]}
      onChange={(v) => onField(name, v ?? "")}
      placeholder={placeholder}
      isClearable={isClearable}
    />
  </FormField>
);

export default OptionField;
