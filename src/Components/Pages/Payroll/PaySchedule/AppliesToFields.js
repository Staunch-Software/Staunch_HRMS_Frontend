// "Applies to": all employees, or a checkbox pick of departments and locations.
import React from "react";
import { Building2, MapPin, Users } from "lucide-react";
import { Alert, Checkbox, FormField, SegmentedControl, Skeleton } from "../../../../ui";
import styles from "./PaySchedule.module.css";

const MODE_OPTIONS = [
  { value: "All", label: "All employees", icon: Users },
  { value: "Specific", label: "Specific groups", icon: Building2 },
];

const GroupList = ({ icon: Icon, title, items, selected, category, loading, onToggle }) => (
  <div className={styles.group}>
    <div className={styles.groupHead}>
      <Icon className={styles.groupIcon} aria-hidden="true" />
      <span className={styles.groupTitle}>{title}</span>
      {selected.length > 0 && <span className={styles.groupCount}>{selected.length} selected</span>}
    </div>
    <div className={styles.groupList}>
      {loading ? (
        <Skeleton lines={3} />
      ) : items.length > 0 ? (
        items.map((item) => (
          <Checkbox
            key={item.id}
            id={`${category}-${item.id}`}
            value={item.id}
            label={item.name}
            checked={selected.includes(item.id)}
            onChange={(e) => onToggle(e, category)}
          />
        ))
      ) : (
        <p className={styles.groupEmpty}>No {title.toLowerCase()} found.</p>
      )}
    </div>
  </div>
);

const AppliesToFields = ({ mode, appliesTo, departments, locations, loading, error, refsError, onModeChange, onToggle }) => (
  <FormField htmlFor="appliesTo" error={error}>
    <div className={styles.appliesTo}>
      <SegmentedControl ariaLabel="Applies to" options={MODE_OPTIONS} value={mode} onChange={onModeChange} />
      {mode === "Specific" && (
        <>
          {refsError && <Alert tone="danger">{refsError}</Alert>}
          <div className={styles.groups}>
            <GroupList
              icon={Building2}
              title="Departments"
              items={departments}
              selected={appliesTo.departments}
              category="departments"
              loading={loading}
              onToggle={onToggle}
            />
            <GroupList
              icon={MapPin}
              title="Locations"
              items={locations}
              selected={appliesTo.locations}
              category="locations"
              loading={loading}
              onToggle={onToggle}
            />
          </div>
        </>
      )}
    </div>
  </FormField>
);

export default AppliesToFields;
