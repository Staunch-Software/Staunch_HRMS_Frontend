// "Add component" button with a menu for the three component types.
import React from "react";
import { ChevronDown, HandCoins, Plus, Receipt, ReceiptText } from "lucide-react";
import { Button, Dropdown } from "../../../../ui";

const AddComponentMenu = ({ onAdd, size = "md" }) => (
  <Dropdown
    trigger={
      <Button variant="primary" size={size} iconLeft={Plus} iconRight={ChevronDown}>
        Add component
      </Button>
    }
    items={[
      { label: "Add earning", icon: HandCoins, onClick: () => onAdd("Earning") },
      { label: "Add deduction", icon: ReceiptText, onClick: () => onAdd("Deduction") },
      { label: "Add reimbursement", icon: Receipt, onClick: () => onAdd("Reimbursement") },
    ]}
  />
);

export default AddComponentMenu;
