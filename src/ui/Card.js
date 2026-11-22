import React from "react";
import styles from "./Card.module.css";
import { cx } from "./utils";

/**
 * White surface with optional header (title, subtitle, actions) and footer.
 * padding: none | sm | md | lg (default md). `none` is for full-bleed tables:
 * the header keeps its padding, the body has none.
 * as: element/tag for the root (default "section"); onClick makes it interactive.
 */
const Card = ({
  title,
  subtitle,
  actions,
  footer,
  padding = "md",
  as: Tag = "section",
  className,
  bodyClassName,
  onClick,
  children,
  ...rest
}) => {
  const hasHeader = Boolean(title || subtitle || actions);
  const titleId = React.useId();
  return (
    <Tag
      className={cx(
        styles.card,
        styles[`pad-${padding}`],
        hasHeader && styles.hasHeader,
        onClick && styles.interactive,
        className
      )}
      aria-labelledby={title ? titleId : undefined}
      onClick={onClick}
      {...rest}
    >
      {hasHeader && (
        <div className={styles.header}>
          <div className={styles.headerText}>
            {title && (
              <h2 id={titleId} className={styles.title}>
                {title}
              </h2>
            )}
            {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
          </div>
          {actions && <div className={styles.actions}>{actions}</div>}
        </div>
      )}
      <div className={cx(styles.body, bodyClassName)}>{children}</div>
      {footer && <div className={styles.footer}>{footer}</div>}
    </Tag>
  );
};

export default Card;
