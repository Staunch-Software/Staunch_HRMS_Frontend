import React, { useId } from "react";
import styles from "./Tooltip.module.css";
import { cx } from "./utils";

/**
 * Simple hover / focus tooltip (CSS only, no portal - avoid inside overflow:hidden parents).
 * content: text or node; placement: top | bottom | left | right (default top)
 * The child should be focusable (button, link) so keyboard users see it too.
 */
const Tooltip = ({ content, placement = "top", className, children }) => {
  const id = useId();
  if (!content) return children;
  const child = React.isValidElement(children)
    ? React.cloneElement(children, { "aria-describedby": id })
    : children;
  return (
    <span className={cx(styles.wrap, className)}>
      {child}
      <span role="tooltip" id={id} className={cx(styles.tip, styles[placement])}>
        {content}
      </span>
    </span>
  );
};

export default Tooltip;
