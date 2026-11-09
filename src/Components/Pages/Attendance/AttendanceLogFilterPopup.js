// AttendanceLogFilterPopup.js
import React, { useState, useEffect } from 'react';
import styles from './AttendanceLogFilterPopup.module.css';

export const STATUS_OPTIONS = [
    { value: 'complete', label: 'Complete (IN + OUT)' },
    { value: 'no_out', label: 'No OUT recorded' },
    { value: 'single', label: 'Single punch' },
    { value: 'unmatched', label: 'Unmatched employee' },
];

const AttendanceLogFilterPopup = ({ isOpen, onClose, onApplyFilters, initialFilters, departmentOptions = [] }) => {
  const [status, setStatus] = useState(initialFilters.status || '');
  const [department, setDepartment] = useState(initialFilters.department || '');
  const [employee, setEmployee] = useState(initialFilters.employee || '');

  useEffect(() => {
    if (isOpen) {
        setStatus(initialFilters.status || '');
        setDepartment(initialFilters.department || '');
        setEmployee(initialFilters.employee || '');
    }
  }, [isOpen, initialFilters]);

  if (!isOpen) return null;

  const handleApply = () => {
    onApplyFilters({ status, department, employee });
    onClose();
  };

  const handleReset = () => {
    setStatus('');
    setDepartment('');
    setEmployee('');
    onApplyFilters({ status: '', department: '', employee: '' });
  };

  const handlePopupClick = (e) => {
    e.stopPropagation();
  };

  return (
    <div className={styles.popupBackdrop} onClick={onClose}>
      <div className={styles.popupContent} onClick={handlePopupClick}>
        <h3>Filter Attendance Log</h3>
        <div className={styles.filterGrid}>
          <div className={styles.filterGroup}>
            <label htmlFor="filterStatus">Status</label>
            <select id="filterStatus" value={status} onChange={(e) => setStatus(e.target.value)} className={styles.filterInput}>
              <option value="">All Status</option>
              {STATUS_OPTIONS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
            </select>
          </div>

          <div className={styles.filterGroup}>
            <label htmlFor="filterDepartment">Department</label>
             <select id="filterDepartment" value={department} onChange={(e) => setDepartment(e.target.value)} className={styles.filterInput}>
                <option value="">All Departments</option>
                {departmentOptions.map(name => <option key={name} value={name}>{name}</option>)}
            </select>
          </div>

          <div className={styles.filterGroup}>
            <label htmlFor="filterEmployee">Employee ID / Name</label>
            <input
              type="text"
              id="filterEmployee"
              placeholder="e.g. STEMP0192 or Gokul"
              value={employee}
              onChange={(e) => setEmployee(e.target.value)}
              className={styles.filterInput}
            />
          </div>
        </div>
        <div className={styles.popupActions}>
          <button onClick={handleReset} className={styles.resetButton}>Reset</button>
          <button onClick={handleApply} className={styles.applyButton}>Apply Filters</button>
          <button onClick={onClose} className={styles.cancelButton}>Close</button>
        </div>
      </div>
    </div>
  );
};

export default AttendanceLogFilterPopup;
