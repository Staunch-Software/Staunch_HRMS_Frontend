import React, { forwardRef } from "react";
import TextInput from "./TextInput";

/** Native date picker styled like TextInput. value / onChange use "YYYY-MM-DD" strings; min / max work. */
const DateInput = forwardRef(function DateInput(props, ref) {
  return <TextInput ref={ref} type="date" {...props} />;
});

DateInput.uiField = true;

export default DateInput;
