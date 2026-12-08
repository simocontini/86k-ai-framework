import "./admin-ui.css";
import type { ReactNode } from "react";
import { Icon } from "./Icon.tsx";
import type { IconName } from "./types.ts";

export interface EmptyStateProps {
  icon: IconName;
  title: string;
  description: string;
  actions?: ReactNode;
}

/** Says what happened and what to do next ("No user matches the filters" + "Clear filters"). */
export function EmptyState({ icon, title, description, actions }: EmptyStateProps) {
  return (
    <div className="k-empty">
      <span className="k-empty__icon">
        <Icon name={icon} size={20} />
      </span>
      <p className="k-empty__title">{title}</p>
      <p className="k-empty__text">{description}</p>
      {actions !== undefined && <div className="k-empty__actions">{actions}</div>}
    </div>
  );
}
