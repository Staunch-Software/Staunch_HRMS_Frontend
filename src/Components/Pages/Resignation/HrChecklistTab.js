import React, { useState } from "react";
import { Check, Pencil, Plus, RotateCcw, Trash2, Ban } from "lucide-react";
import styles from "../../Resignation/Resignation.module.css";
import { Alert, Button, Card, EmptyState, IconButton, formatDate, useToast } from "../../../ui";
import useConfirm from "../../Shared/useConfirm";
import { ItemPill } from "../../Resignation/ResignationPills";
import RemarksModal from "../../Resignation/RemarksModal";
import ExitItemModal from "./ExitItemModal";
import { CATEGORIES, exitProgress, resignationApiService } from "../../../services/resignationApiService";

const STATUS_COPY = {
  COMPLETED: { title: "Mark item as completed?", confirm: "Mark completed", required: false },
  WAIVED: { title: "Waive this item?", confirm: "Waive item", required: true },
  PENDING: { title: "Reopen this item?", confirm: "Reopen item", required: false },
};

const HrChecklistTab = ({ resignation: r, onUpdated }) => {
  const toast = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const [itemModal, setItemModal] = useState(null);
  const [statusChange, setStatusChange] = useState(null);
  const [error, setError] = useState("");
  const canManage = r.actions?.can_manage_exit_items;
  const api = resignationApiService.hr;

  const saveItem = async (body) => {
    const updated = itemModal.item ? await api.updateItem(r.id, itemModal.item.id, body) : await api.addItem(r.id, body);
    toast.success(itemModal.item ? "Checklist item updated." : "Checklist item added.");
    setItemModal(null);
    onUpdated(updated);
  };

  const changeStatus = async (remarks) => {
    const { item, status } = statusChange;
    const updated = await api.updateItem(r.id, item.id, { status, remarks: remarks || null });
    toast.success(`"${item.title}" is now ${status.toLowerCase()}.`);
    setStatusChange(null);
    onUpdated(updated);
  };

  const remove = async (item) => {
    const ok = await confirm({ title: "Remove this item?", message: `"${item.title}" will be removed from the checklist.`, confirmLabel: "Remove item", danger: true });
    if (!ok) return;
    setError("");
    try {
      onUpdated(await api.removeItem(r.id, item.id));
      toast.success("Checklist item removed.");
    } catch (err) {
      setError(err.message || "Could not remove the item.");
    }
  };

  return (
    <div className={styles.body}>
      {error && <Alert tone="danger" onClose={() => setError("")}>{error}</Alert>}
      {!canManage && <Alert tone="info">The checklist can be changed only while the exit is in progress.</Alert>}
      {CATEGORIES.map((cat) => {
        const items = r.exit_items.filter((i) => i.category === cat.value);
        const { total, done } = exitProgress(items);
        return (
          <Card key={cat.value} title={cat.label} subtitle={total ? `${done} of ${total} done` : "No items"}
            actions={canManage && <Button size="sm" iconLeft={Plus} onClick={() => setItemModal({ defaultCategory: cat.value })}>Add item</Button>}>
            {!items.length ? (
              <EmptyState compact title={`No ${cat.label.toLowerCase()} items`} text={canManage ? "Add what must be done before the employee leaves." : undefined} />
            ) : (
              <ul className={styles.items}>
                {items.map((item) => (
                  <li key={item.id} className={styles.item}>
                    <span className={styles.itemMain}>
                      <span className={styles.itemTitle}>{item.title}</span>
                      {item.description && <span className={styles.muted}>{item.description}</span>}
                      {item.responsible_name && <span className={styles.muted}>Responsible: {item.responsible_name}</span>}
                      {item.completed_at && (
                        <span className={styles.muted}>
                          {item.status === "WAIVED" ? "Waived" : "Completed"} {formatDate(item.completed_at)}
                          {item.completed_by_name ? ` by ${item.completed_by_name}` : ""}
                        </span>
                      )}
                      {item.remarks && <span className={styles.muted}>&ldquo;{item.remarks}&rdquo;</span>}
                    </span>
                    <span className={styles.itemSide}>
                      <ItemPill status={item.status} size="sm" />
                      {canManage && (
                        <>
                          {item.status === "PENDING" ? (
                            <>
                              <Button size="sm" variant="soft" iconLeft={Check} onClick={() => setStatusChange({ item, status: "COMPLETED" })}>Complete</Button>
                              <Button size="sm" variant="ghost" iconLeft={Ban} onClick={() => setStatusChange({ item, status: "WAIVED" })}>Waive</Button>
                            </>
                          ) : (
                            <Button size="sm" variant="ghost" iconLeft={RotateCcw} onClick={() => setStatusChange({ item, status: "PENDING" })}>Reopen</Button>
                          )}
                          <IconButton icon={Pencil} label="Edit item" size="sm" onClick={() => setItemModal({ item })} />
                          <IconButton icon={Trash2} label="Remove item" size="sm" variant="danger" onClick={() => remove(item)} />
                        </>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        );
      })}
      {itemModal && <ExitItemModal item={itemModal.item} defaultCategory={itemModal.defaultCategory} onSave={saveItem} onClose={() => setItemModal(null)} />}
      {statusChange && (
        <RemarksModal title={STATUS_COPY[statusChange.status].title} subtitle={statusChange.item.title}
          required={STATUS_COPY[statusChange.status].required} danger={statusChange.status === "WAIVED"}
          label={statusChange.status === "WAIVED" ? "Reason for waiving" : "Remarks"}
          confirmLabel={STATUS_COPY[statusChange.status].confirm} onConfirm={changeStatus} onClose={() => setStatusChange(null)} />
      )}
      {confirmDialog}
    </div>
  );
};

export default HrChecklistTab;
