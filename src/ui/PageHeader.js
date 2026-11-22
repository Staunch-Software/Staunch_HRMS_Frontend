import React from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import styles from "./PageHeader.module.css";
import { cx } from "./utils";

/**
 * Top of every page: optional breadcrumbs, title, subtitle and right-aligned actions.
 * breadcrumbs: [{ label, to? }] - the last item is the current page.
 */
const PageHeader = ({ title, subtitle, breadcrumbs, actions, className, children }) => (
  <header className={cx(styles.header, className)}>
    <div className={styles.text}>
      {breadcrumbs?.length > 0 && (
        <nav aria-label="Breadcrumb">
          <ol className={styles.crumbs}>
            {breadcrumbs.map((crumb, i) => {
              const last = i === breadcrumbs.length - 1;
              return (
                <li key={`${crumb.label}-${i}`} className={styles.crumb}>
                  {crumb.to && !last ? (
                    <Link to={crumb.to} className={styles.crumbLink}>
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className={last ? styles.crumbCurrent : undefined} aria-current={last ? "page" : undefined}>
                      {crumb.label}
                    </span>
                  )}
                  {!last && <ChevronRight className={styles.crumbSep} aria-hidden="true" />}
                </li>
              );
            })}
          </ol>
        </nav>
      )}
      {title && <h2 className={styles.title}>{title}</h2>}
      {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
      {children}
    </div>
    {actions && <div className={styles.actions}>{actions}</div>}
  </header>
);

/** Vertical page stack with the standard 20px gap between sections. */
export const Page = ({ className, children, ...rest }) => (
  <div className={cx(styles.page, className)} {...rest}>
    {children}
  </div>
);

/**
 * Responsive grid. columns: number, or a CSS grid-template-columns string.
 * min: minimum column width for auto-fit (e.g. min={260} -> as many 260px+ columns as fit).
 */
export const Grid = ({ columns, min, gap, className, style, children, ...rest }) => {
  const template = min
    ? `repeat(auto-fit, minmax(min(${min}px, 100%), 1fr))`
    : typeof columns === "number"
      ? `repeat(${columns}, minmax(0, 1fr))`
      : columns;
  return (
    <div
      className={cx(styles.grid, className)}
      style={{ gridTemplateColumns: template, ...(gap !== undefined ? { gap } : null), ...style }}
      {...rest}
    >
      {children}
    </div>
  );
};

export default PageHeader;
