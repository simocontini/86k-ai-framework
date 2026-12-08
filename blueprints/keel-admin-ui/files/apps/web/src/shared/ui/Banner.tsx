import "./admin-ui.css";
import type { ReactNode } from "react";
import { Icon } from "./Icon.tsx";
import { IconButton } from "./IconButton.tsx";
import { getMessages } from "./messages.ts";
import type { IconName, Tone } from "./types.ts";

export interface BannerProps {
  tone: Tone;
  title?: string;
  children: ReactNode;
  actions?: ReactNode;
  onDismiss?: () => void;
}

const ICONS: Record<Tone, IconName> = {
  info: "info",
  success: "circle-check",
  warning: "triangle-alert",
  danger: "circle-alert",
  neutral: "info",
};

/** System message inside the page, above the content it refers to. Icon + title: colour is never alone. */
export function Banner({ tone, title, children, actions, onDismiss }: BannerProps) {
  return (
    <div className={`k-banner k-banner--${tone}`} role={tone === "danger" ? "alert" : "status"}>
      <span className="k-banner__icon">
        <Icon name={ICONS[tone]} />
      </span>
      <div className="k-banner__body">
        {title !== undefined && <span className="k-banner__title">{title}</span>}
        <span className="k-banner__text">{children}</span>
      </div>
      {actions !== undefined && <div className="k-banner__actions">{actions}</div>}
      {onDismiss && <IconButton icon="x" label={getMessages().close} size="sm" onClick={onDismiss} />}
    </div>
  );
}
