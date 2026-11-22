import React, { useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import styles from "./Modal.module.css";
import IconButton from "./IconButton";
import { cx, useDialogFocus, useEscape } from "./utils";

// Shared by Modal and Drawer.
export const DialogFrame = ({
  open,
  onClose,
  title,
  subtitle,
  footer,
  size,
  drawer = false,
  closeOnOverlay = true,
  closeOnEsc = true,
  hideClose = false,
  className,
  bodyClassName,
  children,
}) => {
  const panelRef = useRef(null);
  const titleId = useId();
  useEscape(open && closeOnEsc, () => onClose?.());
  useDialogFocus(open, panelRef);
  if (!open) return null;

  return createPortal(
    <div
      className={cx(styles.overlay, drawer && styles.drawerOverlay)}
      onMouseDown={(e) => {
        if (closeOnOverlay && e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        className={cx(styles.panel, drawer && styles.drawer, styles[size], className)}
      >
        {(title || !hideClose) && (
          <div className={styles.header}>
            <div>
              {title && (
                <h2 id={titleId} className={styles.title}>
                  {title}
                </h2>
              )}
              {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
            </div>
            {!hideClose && <IconButton icon={X} label="Close" size="sm" onClick={onClose} className={styles.close} />}
          </div>
        )}
        <div className={cx(styles.body, bodyClassName)}>{children}</div>
        {footer && <div className={styles.footer}>{footer}</div>}
      </div>
    </div>,
    document.body
  );
};

/**
 * Centred dialog rendered in a portal.
 * open; onClose; title; subtitle; footer: node (buttons, right-aligned);
 * size: sm (420) | md (560, default) | lg (760) | xl (1040)
 * closeOnOverlay / closeOnEsc (default true); hideClose: hide the X button.
 * Focus moves into the dialog (an element with data-autofocus wins), Tab is
 * trapped, body scroll is locked and focus returns to the trigger on close.
 */
const Modal = ({ size = "md", ...props }) => <DialogFrame size={size} {...props} />;

export default Modal;
