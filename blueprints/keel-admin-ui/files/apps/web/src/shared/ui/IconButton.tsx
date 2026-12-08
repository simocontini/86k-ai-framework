import "./admin-ui.css";
import type { MouseEventHandler } from "react";
import { Icon } from "./Icon.tsx";
import { Tooltip } from "./Tooltip.tsx";
import type { IconName } from "./types.ts";

export interface IconButtonProps {
  icon: IconName;
  /** Becomes the accessible name and the tooltip. */
  label: string;
  shortcut?: string;
  size?: "md" | "sm";
  variant?: "ghost" | "outline";
  disabled?: boolean;
  onClick?: MouseEventHandler<HTMLButtonElement>;
}

/** Icon-only button. The label is required: it is the accessible name and the tooltip. */
export function IconButton({ icon, label, shortcut, size = "md", variant = "ghost", disabled = false, onClick }: IconButtonProps) {
  const className = ["k-icon-btn", variant === "outline" ? "k-icon-btn--outline" : "", size === "sm" ? "k-icon-btn--sm" : ""].filter(Boolean).join(" ");
  return (
    <Tooltip content={label} shortcut={shortcut}>
      <button type="button" className={className} aria-label={label} disabled={disabled} onClick={onClick}>
        <Icon name={icon} size={size === "sm" ? 15 : 16} />
      </button>
    </Tooltip>
  );
}
