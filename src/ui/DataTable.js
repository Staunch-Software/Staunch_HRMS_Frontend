import React from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import styles from "./DataTable.module.css";
import Checkbox from "./Checkbox";
import EmptyState from "./EmptyState";
import Pagination from "./Pagination";
import Skeleton from "./Skeleton";
import { cx } from "./utils";
import { getKey, getValue, useTableState } from "./tableUtils";

/** Full prop reference and examples: src/ui/README.md#datatable */
const DataTable = ({
  columns = [],
  rows = [],
  rowKey = "id",
  loading = false,
  skeletonRows = 5,
  emptyState,
  selectable = false,
  selectedKeys = [],
  onSelectionChange,
  onRowClick,
  rowActions,
  rowClassName,
  sort,
  onSortChange,
  defaultSort,
  pagination,
  stickyHeader = true,
  stackOnMobile = false,
  maxHeight,
  dense = false,
  caption,
  className,
}) => {
  const { activeSort, toggleSort, visible, pageInfo } = useTableState({
    rows, columns, sort, onSortChange, defaultSort, pagination,
  });
  const selected = new Set(selectedKeys);
  const visibleKeys = visible.map((row, i) => getKey(row, rowKey, i));
  const allSelected = visibleKeys.length > 0 && visibleKeys.every((k) => selected.has(k));
  const someSelected = visibleKeys.some((k) => selected.has(k));
  const colCount = columns.length + (selectable ? 1 : 0) + (rowActions ? 1 : 0);

  const toggleAll = () => {
    const next = new Set(selected);
    visibleKeys.forEach((k) => {
      if (allSelected) next.delete(k);
      else next.add(k);
    });
    onSelectionChange?.([...next]);
  };
  const toggleOne = (key) => {
    const next = new Set(selected);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    onSelectionChange?.([...next]);
  };
  const alignClass = (align) => (align === "right" ? styles.right : align === "center" ? styles.center : undefined);
  const stop = (e) => e.stopPropagation();

  const header = (
    <tr>
      {selectable && (
        <th className={cx(styles.th, styles.checkCell)} scope="col">
          <Checkbox aria-label="Select all rows" checked={allSelected} indeterminate={!allSelected && someSelected} onChange={toggleAll} />
        </th>
      )}
      {columns.map((col) => {
        const sorted = activeSort?.key === col.key;
        const SortIcon = !sorted ? ChevronsUpDown : activeSort.direction === "asc" ? ArrowUp : ArrowDown;
        return (
          <th
            key={col.key}
            scope="col"
            className={cx(styles.th, alignClass(col.align), sorted && styles.sorted, col.headerClassName)}
            style={{ width: col.width, minWidth: col.minWidth }}
            aria-sort={sorted ? (activeSort.direction === "asc" ? "ascending" : "descending") : undefined}
          >
            {col.sortable ? (
              <button type="button" className={styles.sortButton} onClick={() => toggleSort(col.key)}>
                {col.header}
                <SortIcon className={styles.sortIcon} aria-hidden="true" />
              </button>
            ) : (
              col.header
            )}
          </th>
        );
      })}
      {rowActions && <th className={cx(styles.th, styles.actionsCell)} scope="col"><span className="sr-only">Actions</span></th>}
    </tr>
  );

  let body;
  if (loading) {
    body = Array.from({ length: skeletonRows }, (_, i) => (
      <tr key={`sk-${i}`} className={styles.tr}>
        {Array.from({ length: colCount }, (__, j) => (
          <td key={j} className={styles.td}>
            <Skeleton width={j === 0 ? "70%" : "55%"} />
          </td>
        ))}
      </tr>
    ));
  } else if (visible.length === 0) {
    const empty = React.isValidElement(emptyState) ? emptyState : <EmptyState compact title="No records found" {...(emptyState || {})} />;
    body = (
      <tr>
        <td colSpan={colCount} className={styles.emptyCell}>{empty}</td>
      </tr>
    );
  } else {
    body = visible.map((row, index) => {
      const key = visibleKeys[index];
      const isSelected = selected.has(key);
      return (
        <tr
          key={key}
          className={cx(styles.tr, onRowClick && styles.clickable, isSelected && styles.selected, rowClassName?.(row))}
          onClick={onRowClick ? () => onRowClick(row) : undefined}
          tabIndex={onRowClick ? 0 : undefined}
          onKeyDown={onRowClick ? (event) => {
            if (event.target === event.currentTarget && event.key === "Enter") onRowClick(row);
          } : undefined}
          aria-selected={selectable ? isSelected : undefined}
        >
          {selectable && (
            <td className={cx(styles.td, styles.checkCell)} onClick={stop}>
              <Checkbox aria-label="Select row" checked={isSelected} onChange={() => toggleOne(key)} />
            </td>
          )}
          {columns.map((col) => {
            const value = getValue(row, col);
            return (
              <td key={col.key} data-title={stackOnMobile && typeof col.header === "string" ? col.header : undefined} className={cx(styles.td, alignClass(col.align), col.align === "right" && styles.num, col.className)}>
                {col.render ? col.render(row, value, index) : value ?? "-"}
              </td>
            );
          })}
          {rowActions && (
            <td className={cx(styles.td, styles.actionsCell)} onClick={stop}>
              <div className={styles.actions}>{rowActions(row)}</div>
            </td>
          )}
        </tr>
      );
    });
  }

  return (
    <div className={cx(styles.wrap, className)}>
      <div className={styles.scroller} style={maxHeight ? { maxHeight } : undefined}>
        <table className={cx(styles.table, stackOnMobile && styles.records, stickyHeader && styles.sticky, dense && styles.dense, styles.hoverable)}>
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>{header}</thead>
          <tbody className={styles.tbody}>{body}</tbody>
        </table>
      </div>
      {pageInfo && !loading && pageInfo.total > 0 && <Pagination {...pageInfo} />}
    </div>
  );
};

export default DataTable;
