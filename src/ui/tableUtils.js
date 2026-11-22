import { useMemo, useState } from "react";

export const getKey = (row, rowKey, index) =>
  typeof rowKey === "function" ? rowKey(row, index) : row?.[rowKey] ?? index;

export const getValue = (row, column) => {
  if (typeof column.accessor === "function") return column.accessor(row);
  const path = column.accessor ?? column.key;
  if (!path) return undefined;
  return String(path)
    .split(".")
    .reduce((obj, part) => (obj === null || obj === undefined ? obj : obj[part]), row);
};

const compare = (a, b) => {
  const blankA = a === null || a === undefined || a === "";
  const blankB = b === null || b === undefined || b === "";
  if (blankA || blankB) return blankA === blankB ? 0 : blankA ? 1 : -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  const na = Number(a);
  const nb = Number(b);
  if (!Number.isNaN(na) && !Number.isNaN(nb) && String(a).trim() !== "" && String(b).trim() !== "") return na - nb;
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" });
};

// Client or controlled sort + pagination state for DataTable.
export const useTableState = ({ rows, columns, sort, onSortChange, defaultSort, pagination }) => {
  const [innerSort, setInnerSort] = useState(defaultSort || null);
  const controlledSort = sort !== undefined;
  const activeSort = controlledSort ? sort : innerSort;

  const serverPaged = Boolean(pagination && typeof pagination === "object" && pagination.onPageChange);
  const clientPaged = Boolean(pagination) && !serverPaged;
  const [innerPage, setInnerPage] = useState(1);
  const [innerSize, setInnerSize] = useState((typeof pagination === "object" && pagination.pageSize) || 10);

  const toggleSort = (key) => {
    const next =
      activeSort?.key !== key
        ? { key, direction: "asc" }
        : activeSort.direction === "asc"
          ? { key, direction: "desc" }
          : null;
    if (controlledSort) onSortChange?.(next);
    else {
      setInnerSort(next);
      onSortChange?.(next);
    }
    if (clientPaged) setInnerPage(1);
  };

  const sorted = useMemo(() => {
    if (controlledSort || !activeSort) return rows;
    const column = columns.find((c) => c.key === activeSort.key);
    if (!column) return rows;
    const value = column.sortValue || ((row) => getValue(row, column));
    const dir = activeSort.direction === "desc" ? -1 : 1;
    return [...rows].sort((a, b) => compare(value(a), value(b)) * dir);
  }, [rows, columns, activeSort, controlledSort]);

  let pageInfo = null;
  let visible = sorted;
  if (serverPaged) {
    pageInfo = {
      page: pagination.page,
      pageSize: pagination.pageSize,
      total: pagination.total ?? rows.length,
      onPageChange: pagination.onPageChange,
      onPageSizeChange: pagination.onPageSizeChange,
      pageSizeOptions: pagination.pageSizeOptions,
    };
  } else if (clientPaged) {
    const pages = Math.max(1, Math.ceil(sorted.length / innerSize));
    const page = Math.min(innerPage, pages);
    visible = sorted.slice((page - 1) * innerSize, page * innerSize);
    pageInfo = {
      page,
      pageSize: innerSize,
      total: sorted.length,
      onPageChange: setInnerPage,
      onPageSizeChange: (size) => {
        setInnerSize(size);
        setInnerPage(1);
      },
      pageSizeOptions: typeof pagination === "object" ? pagination.pageSizeOptions : undefined,
    };
  }
  return { activeSort, toggleSort, visible, pageInfo };
};
