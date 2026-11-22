import React, { forwardRef } from "react";
import { Link } from "react-router-dom";
import styles from "./Button.module.css";
import { cx, renderIcon } from "./utils";

/**
 * variant: primary | secondary | ghost | soft | danger | link   (default secondary)
 * size: sm | md                                                 (default md)
 * iconLeft / iconRight: lucide component or element
 * loading: shows a spinner and disables the button
 * to: renders a react-router Link; href: renders an <a>
 */
const Button = forwardRef(function Button(
  {
    variant = "secondary",
    size = "md",
    iconLeft,
    iconRight,
    loading = false,
    fullWidth = false,
    disabled,
    type = "button",
    to,
    href,
    className,
    children,
    ...rest
  },
  ref
) {
  const classes = cx(
    styles.button,
    styles[variant],
    size === "sm" && styles.sm,
    fullWidth && styles.fullWidth,
    loading && styles.loading,
    className
  );
  const content = (
    <>
      {renderIcon(iconLeft, { className: styles.icon })}
      {children !== undefined && children !== null && <span className={styles.content}>{children}</span>}
      {renderIcon(iconRight, { className: styles.icon })}
      {loading && <span className={styles.spinner} aria-hidden="true" />}
    </>
  );

  if (to && !disabled) {
    return (
      <Link ref={ref} to={to} className={classes} {...rest}>
        {content}
      </Link>
    );
  }
  if (href && !disabled) {
    return (
      <a ref={ref} href={href} className={classes} {...rest}>
        {content}
      </a>
    );
  }
  return (
    <button
      ref={ref}
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {content}
    </button>
  );
});

export default Button;
