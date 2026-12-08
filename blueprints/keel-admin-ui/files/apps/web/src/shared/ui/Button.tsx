import "./admin-ui.css";
import type { MouseEventHandler, ReactNode } from "react";
import { Icon } from "./Icon.tsx";
import { Spinner } from "./Spinner.tsx";
import type { IconName } from "./types.ts";

export interface ButtonProps {
  variant?: "primary" | "secondary" | "ghost" | "accent" | "assist" | "danger";
  /** `md` = control-lg (page header), `sm` = control-md (toolbars, forms, dialogs). */
  size?: "md" | "sm";
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  /** Renders a link styled as a button. */
  href?: string;
  type?: "button" | "submit";
  onClick?: MouseEventHandler<HTMLButtonElement>;
  children: ReactNode;
}

/** Button whose label starts with a verb, in sentence case. One `primary` per view. */
export function Button({ variant = "secondary", size = "md", icon, loading = false, disabled = false, href, type = "button", onClick, children }: ButtonProps) {
  const className = `k-btn k-btn--${variant}${size === "sm" ? " k-btn--sm" : ""}`;
  const content = (
    <>
      {loading ? <Spinner /> : icon && <Icon name={icon} />}
      {children}
    </>
  );
  if (href !== undefined && !disabled) {
    return (
      <a className={className} href={href}>
        {content}
      </a>
    );
  }
  return (
    <button className={className} type={type} disabled={disabled} aria-busy={loading || undefined} onClick={loading ? undefined : onClick}>
      {content}
    </button>
  );
}
