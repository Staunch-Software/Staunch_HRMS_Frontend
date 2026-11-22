import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import styles from "./DataTable.module.css";
import { cx } from "./utils";
import { formatNumber } from "./format";

// 1 … 4 5 6 … 20
const pageList = (page, pages) => {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const set = new Set([1, pages, page - 1, page, page + 1]);
  if (page <= 3) [2, 3, 4].forEach((p) => set.add(p));
  if (page >= pages - 2) [pages - 3, pages - 2, pages - 1].forEach((p) => set.add(p));
  const sorted = [...set].filter((p) => p >= 1 && p <= pages).sort((a, b) => a - b);
  return sorted.flatMap((p, i) => (i > 0 && p - sorted[i - 1] > 1 ? ["…", p] : [p]));
};

/**
 * "Showing 1 to 10 of 240" + page size + page buttons. Used by DataTable;
 * usable on its own under any list.
 * page (1-based); pageSize; total; onPageChange(page); onPageSizeChange(size); pageSizeOptions
 */
const Pagination = ({ page, pageSize, total, onPageChange, onPageSizeChange, pageSizeOptions = [10, 25, 50, 100], className }) => {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <div className={cx(styles.footer, className)}>
      <div className={styles.footerLeft}>
        <span>
          Showing {formatNumber(from)} to {formatNumber(to)} of {formatNumber(total)}
        </span>
        {onPageSizeChange && (
          <label className={styles.pageSize}>
            <span>Rows</span>
            <select
              className={styles.pageSizeSelect}
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <nav className={styles.pages} aria-label="Pagination">
        <button
          type="button"
          className={styles.pageButton}
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
        >
          <ChevronLeft className={styles.pageIcon} aria-hidden="true" />
        </button>
        {pageList(page, pages).map((p, i) =>
          p === "…" ? (
            <span key={`gap-${i}`} className={styles.ellipsis}>
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              className={cx(styles.pageButton, p === page && styles.pageCurrent)}
              aria-current={p === page ? "page" : undefined}
              onClick={() => p !== page && onPageChange(p)}
            >
              {p}
            </button>
          )
        )}
        <button
          type="button"
          className={styles.pageButton}
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pages}
          aria-label="Next page"
        >
          <ChevronRight className={styles.pageIcon} aria-hidden="true" />
        </button>
      </nav>
    </div>
  );
};

export default Pagination;
