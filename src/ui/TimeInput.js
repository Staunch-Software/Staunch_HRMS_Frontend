import React, { forwardRef } from "react";
import TextInput from "./TextInput";

/** Native time picker styled like TextInput. value / onChange use "HH:MM" strings; step in seconds. */
const TimeInput = forwardRef(function TimeInput(props, ref) {
  return <TextInput ref={ref} type="time" {...props} />;
});

TimeInput.uiField = true;

export default TimeInput;
