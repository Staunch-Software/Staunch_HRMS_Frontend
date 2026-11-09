// AttendanceLogContent.js
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import styles from './AttendanceLogContent.module.css';
import { IoFilter, IoChevronDown, IoChevronForward, IoSync } from "react-icons/io5";
import AttendanceLogFilterPopup from "./AttendanceLogFilterPopup";
import { attendanceApiService } from "../../../services/attendanceApiService";

const formatDate = (date) => {
    const d = new Date(date);
    const safe = isNaN(d.getTime()) ? new Date() : d;
    const year = safe.getFullYear();
    const month = (`0${safe.getMonth() + 1}`).slice(-2);
    const day = (`0${safe.getDate()}`).slice(-2);
    return `${year}-${month}-${day}`;
};

// Punch times are naive local (IST) datetimes from the device, e.g.
// "2026-10-29T09:01:00" — read HH:MM straight from the string so no
// timezone conversion can shift them.
const hhmm = (value) => {
    if (!value) return null;
    const match = /T(\d{2}):(\d{2})/.exec(value);
    return match ? `${match[1]}:${match[2]}` : value;
};

const displayDate = (isoDate) => {
    if (!isoDate) return '-';
    const [y, m, d] = isoDate.split('-');
    return `${d}-${m}-${y}`;
};

const formatWorked = (minutes) => {
    if (minutes === null || minutes === undefined) return '-';
    return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
};

// Sync-run timestamps are timezone-aware (UTC) — show them in local time.
const formatSyncTime = (value) => {
    if (!value) return '-';
    const d = new Date(value);
    if (isNaN(d.getTime())) return value;
    return d.toLocaleString(undefined, {
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
    });
};

const statusBadges = (row) => {
    const badges = [];
    if (!row.isMatched) badges.push({ key: 'unmatched', label: 'Unmatched employee', className: styles.badgeUnmatched });
    if (row.isSinglePunch) badges.push({ key: 'single', label: 'Single punch', className: styles.badgeSingle });
    if (row.isFallbackOut) badges.push({ key: 'no_out', label: 'No OUT recorded', className: styles.badgeWarn });
    if (row.isFallbackIn) badges.push({ key: 'no_in', label: 'No IN recorded', className: styles.badgeWarn });
    if (!row.isSinglePunch && !row.isFallbackOut && !row.isFallbackIn) {
        badges.push({ key: 'complete', label: 'Present', className: styles.badgeOk });
    }
    return badges;
};

const matchesStatus = (row, status) => {
    switch (status) {
        case 'complete': return !row.isSinglePunch && !row.isFallbackOut && !row.isFallbackIn;
        case 'no_out': return row.isFallbackOut;
        case 'single': return row.isSinglePunch;
        case 'unmatched': return !row.isMatched;
        default: return true;
    }
};

const rowKey = (row) => `${row.employeeCode}|${row.workDate}`;

const AttendanceLogContent = () => {
    const today = formatDate(new Date());
    const [dateFrom, setDateFrom] = useState(today);
    const [dateTo, setDateTo] = useState(today);
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [lastSync, setLastSync] = useState(null);
    const [syncing, setSyncing] = useState(false);
    const [syncMessage, setSyncMessage] = useState('');
    const [expanded, setExpanded] = useState({});
    const [isFilterPopupOpen, setIsFilterPopupOpen] = useState(false);
    const [activeFilters, setActiveFilters] = useState({ status: '', department: '', employee: '' });

    const rangeInvalid = dateTo < dateFrom;

    const loadDaily = useCallback(async () => {
        if (rangeInvalid) return;
        setLoading(true);
        setError('');
        try {
            const data = await attendanceApiService.getDaily({ dateFrom, dateTo });
            setRows(data);
            setExpanded({});
        } catch (err) {
            setError(err.message || 'Failed to load attendance.');
            setRows([]);
        } finally {
            setLoading(false);
        }
    }, [dateFrom, dateTo, rangeInvalid]);

    const loadLastSync = useCallback(async () => {
        try {
            const runs = await attendanceApiService.getSyncRuns(1);
            setLastSync(runs[0] || null);
        } catch (err) {
            setLastSync(null);
        }
    }, []);

    useEffect(() => { loadDaily(); }, [loadDaily]);
    useEffect(() => { loadLastSync(); }, [loadLastSync]);

    const handleSyncNow = async () => {
        if (rangeInvalid) return;
        setSyncing(true);
        setSyncMessage('');
        try {
            const run = await attendanceApiService.syncNow({ dateFrom, dateTo });
            setLastSync(run);
            setSyncMessage(
                run.status === 'success'
                    ? `Synced: ${run.recordsFetched} punches fetched, ${run.recordsNew} new, ${run.daysRecomputed} employee-days updated.`
                    : `Sync failed: ${run.errorMessage || 'unknown error'}`
            );
            await loadDaily();
        } catch (err) {
            setSyncMessage(`Sync failed: ${err.message}`);
        } finally {
            setSyncing(false);
        }
    };

    const toggleRow = async (row) => {
        const key = rowKey(row);
        if (expanded[key]) {
            setExpanded(prev => {
                const next = { ...prev };
                delete next[key];
                return next;
            });
            return;
        }
        setExpanded(prev => ({ ...prev, [key]: { loading: true, punches: [], error: '' } }));
        try {
            const punches = await attendanceApiService.getPunches({ workDate: row.workDate, employeeCode: row.employeeCode });
            setExpanded(prev => (prev[key] ? { ...prev, [key]: { loading: false, punches, error: '' } } : prev));
        } catch (err) {
            setExpanded(prev => (prev[key] ? { ...prev, [key]: { loading: false, punches: [], error: err.message } } : prev));
        }
    };

    const departmentOptions = useMemo(
        () => [...new Set(rows.map(r => r.department).filter(Boolean))].sort(),
        [rows]
    );

    const logData = useMemo(() => {
        const term = activeFilters.employee.trim().toLowerCase();
        return rows.filter(row => {
            const name = (row.employeeName || row.username || '').toLowerCase();
            const employeeMatch = !term || row.employeeCode.toLowerCase().includes(term) || name.includes(term);
            const departmentMatch = !activeFilters.department || row.department === activeFilters.department;
            return employeeMatch && departmentMatch && matchesStatus(row, activeFilters.status);
        });
    }, [rows, activeFilters]);

    const filtersActive = Boolean(activeFilters.status || activeFilters.department || activeFilters.employee);

    return (
        <div className={styles.container}>
            <div className={styles.headerContainer}>
                 <div className={styles.titleContainer}>
                    <h2 className={styles.title}>Attendance Log</h2>
                    <button
                        onClick={() => setIsFilterPopupOpen(true)}
                        className={`${styles.filterButton} ${filtersActive ? styles.filterButtonActive : ''}`}
                        title="Filter Logs"
                    >
                         <IoFilter size="1.1em"/>
                    </button>
                </div>
                <div className={styles.datePickerContainer}>
                    <label htmlFor="logDateFrom" className={styles.datePickerLabel}>From:</label>
                    <input
                        type="date"
                        id="logDateFrom"
                        value={dateFrom}
                        max={today}
                        onChange={(e) => setDateFrom(e.target.value)}
                        className={styles.datePicker}
                    />
                    <label htmlFor="logDateTo" className={styles.datePickerLabel}>To:</label>
                    <input
                        type="date"
                        id="logDateTo"
                        value={dateTo}
                        onChange={(e) => setDateTo(e.target.value)}
                        className={styles.datePicker}
                    />
                    <button
                        type="button"
                        onClick={handleSyncNow}
                        disabled={syncing || rangeInvalid}
                        className={styles.syncButton}
                        title="Fetch punches from Matrix COSEC for the selected range"
                    >
                        <IoSync className={syncing ? styles.spin : ''} />
                        {syncing ? 'Syncing...' : 'Sync now'}
                    </button>
                </div>
            </div>

            <div className={styles.syncInfo}>
                <span>
                    Last sync:{' '}
                    {lastSync ? (
                        <>
                            {formatSyncTime(lastSync.finishedAt || lastSync.startedAt)}{' '}
                            <span className={
                                lastSync.status === 'success' ? styles.syncOk
                                    : lastSync.status === 'failed' ? styles.syncFailed : styles.syncRunning
                            }>
                                ({lastSync.status})
                            </span>
                            {lastSync.triggeredBy === 'scheduler' ? ' - scheduled' : ''}
                        </>
                    ) : 'never'}
                </span>
                {syncMessage && <span className={styles.syncMessage}>{syncMessage}</span>}
                {rangeInvalid && <span className={styles.syncFailed}>"To" date must be on or after "From" date.</span>}
            </div>

            <hr className={styles.divider} />

            <div className={styles.tableContainer}>
                <div className={styles.attendanceLogTable}>
                    <div className={`${styles.tableRow} ${styles.tableHeader}`}>
                        <div className={`${styles.tableCell} ${styles.idCell} ${styles.sticky}`}>Employee ID</div>
                        <div className={`${styles.tableCell} ${styles.employeeCell} ${styles.sticky}`}>Name</div>
                        <div className={styles.tableCell}>Date</div>
                        <div className={styles.tableCell}>Punch In</div>
                        <div className={styles.tableCell}>Punch Out</div>
                        <div className={styles.tableCell}>Worked Hours</div>
                        <div className={styles.tableCell}>Department</div>
                        <div className={styles.tableCell}>Status</div>
                    </div>

                    {loading ? (
                        <div className={`${styles.tableCell} ${styles.noItemsMessage}`}>Loading attendance...</div>
                    ) : error ? (
                        <div className={`${styles.tableCell} ${styles.noItemsMessage} ${styles.errorMessage}`}>{error}</div>
                    ) : logData.length > 0 ? (
                        logData.map(row => {
                            const key = rowKey(row);
                            const detail = expanded[key];
                            return (
                                <React.Fragment key={key}>
                                    <div
                                        className={`${styles.tableRow} ${styles.clickableRow}`}
                                        onClick={() => toggleRow(row)}
                                        title="Show raw punches"
                                    >
                                        <div className={`${styles.tableCell} ${styles.idCell} ${styles.sticky}`}>
                                            {detail ? <IoChevronDown className={styles.chevron} /> : <IoChevronForward className={styles.chevron} />}
                                            {row.employeeCode}
                                        </div>
                                        <div className={`${styles.tableCell} ${styles.employeeCell} ${styles.sticky}`}>
                                            {row.employeeName || row.username || '-'}
                                        </div>
                                        <div className={styles.tableCell}>{displayDate(row.workDate)}</div>
                                        <div className={styles.tableCell}>{hhmm(row.punchIn) || '-'}</div>
                                        <div className={styles.tableCell}>
                                            {hhmm(row.punchOut) || '-'}
                                            {row.isFallbackOut && <span className={styles.fallbackMark} title="Last punch of the day (no OUT punch recorded)">*</span>}
                                        </div>
                                        <div className={styles.tableCell}>{formatWorked(row.workedMinutes)}</div>
                                        <div className={styles.tableCell}>{row.department || '-'}</div>
                                        <div className={`${styles.tableCell} ${styles.badgeCell}`}>
                                            {statusBadges(row).map(b => (
                                                <span key={b.key} className={`${styles.badge} ${b.className}`}>{b.label}</span>
                                            ))}
                                        </div>
                                    </div>
                                    {detail && (
                                        <div className={styles.tableRow}>
                                            <div className={`${styles.tableCell} ${styles.detailCell}`}>
                                                {detail.loading ? 'Loading punches...' : detail.error ? (
                                                    <span className={styles.syncFailed}>{detail.error}</span>
                                                ) : (
                                                    <table className={styles.punchTable}>
                                                        <thead>
                                                            <tr>
                                                                <th>Punch Time</th>
                                                                <th>Direction</th>
                                                                <th>Device</th>
                                                                <th>Matrix User ID</th>
                                                                <th>Received by Matrix</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {detail.punches.map(p => (
                                                                <tr key={p.id}>
                                                                    <td>{hhmm(p.eventDatetime)}</td>
                                                                    <td>
                                                                        <span className={`${styles.badge} ${p.direction === 'IN' ? styles.badgeOk : styles.badgeOut}`}>
                                                                            {p.direction}
                                                                        </span>
                                                                    </td>
                                                                    <td>{p.deviceName || '-'}</td>
                                                                    <td>{p.rawUserid}</td>
                                                                    <td>
                                                                        {p.receivedAt
                                                                            ? `${displayDate(p.receivedAt.slice(0, 10))} ${hhmm(p.receivedAt)}`
                                                                            : '-'}
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </React.Fragment>
                            );
                        })
                    ) : (
                        <div className={`${styles.tableCell} ${styles.noItemsMessage}`}>
                            No attendance records found for {displayDate(dateFrom)}
                            {dateTo !== dateFrom ? ` to ${displayDate(dateTo)}` : ''}
                            {filtersActive ? ' with the applied filters' : ''}. Use "Sync now" to fetch from Matrix.
                        </div>
                    )}
                </div>
            </div>

            {!loading && !error && rows.length > 0 && (
                <div className={styles.footerNote}>
                    Showing {logData.length} of {rows.length} employee-days. * Punch Out is the last punch of the day when no OUT punch was recorded (the New Office device records IN only).
                </div>
            )}

             <AttendanceLogFilterPopup
                isOpen={isFilterPopupOpen}
                onClose={() => setIsFilterPopupOpen(false)}
                onApplyFilters={setActiveFilters}
                initialFilters={activeFilters}
                departmentOptions={departmentOptions}
             />
        </div>
    );
};

export default AttendanceLogContent;
