import React from "react";
import { DialogFrame } from "./Modal";

/**
 * Right-side panel for details and edit forms; same props as Modal.
 * size: sm (380) | md (480, default) | lg (680) | xl (920). Full width on phones.
 */
const Drawer = ({ size = "md", ...props }) => <DialogFrame drawer size={size} {...props} />;

export default Drawer;
