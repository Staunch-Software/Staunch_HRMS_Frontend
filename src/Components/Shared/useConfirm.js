// Promise-based confirmation dialog that replaces window.confirm:
//   const [confirm, confirmDialog] = useConfirm();
//   if (!(await confirm({ title, message, confirmLabel, danger: true }))) return;
//   ... render {confirmDialog} once in the component.
import React, { useCallback, useRef, useState } from "react";
import Modal from "../../ui/Modal";
import Button from "../../ui/Button";
import styles from "./FormLayout.module.css";

const useConfirm = () => {
  const [request, setRequest] = useState(null);
  const resolver = useRef(null);

  const confirm = useCallback(
    (options) =>
      new Promise((resolve) => {
        resolver.current = resolve;
        setRequest(options || {});
      }),
    []
  );

  const finish = (result) => {
    resolver.current?.(result);
    resolver.current = null;
    setRequest(null);
  };

  const dialog = (
    <Modal
      open={Boolean(request)}
      onClose={() => finish(false)}
      size="sm"
      title={request?.title || "Are you sure?"}
      footer={
        <>
          <Button onClick={() => finish(false)}>{request?.cancelLabel || "Cancel"}</Button>
          <Button variant={request?.danger ? "danger" : "primary"} onClick={() => finish(true)} data-autofocus>
            {request?.confirmLabel || "Confirm"}
          </Button>
        </>
      }
    >
      <p className={styles.confirmText}>{request?.message}</p>
    </Modal>
  );

  return [confirm, dialog];
};

export default useConfirm;
