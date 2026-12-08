import "./admin-ui.css";
import type { ReactNode } from "react";
import { Icon } from "./Icon.tsx";
import { getMessages } from "./messages.ts";

export interface PageHeaderProps {
  title: string;
  description?: string;
  breadcrumbs?: readonly { label: string; href: string }[];
  status?: ReactNode;
  actions?: ReactNode;
}

/** Page title (one per view), optional breadcrumbs, status and the page actions. */
export function PageHeader({ title, description, breadcrumbs, status, actions }: PageHeaderProps) {
  return (
    <header className="k-page-head">
      <div className="k-page-head__text">
        {breadcrumbs !== undefined && breadcrumbs.length > 0 && (
          <nav aria-label={getMessages().breadcrumb}>
            <ol className="k-crumbs">
              {breadcrumbs.map((crumb) => (
                <li key={crumb.href} style={{ display: "contents" }}>
                  <a href={crumb.href}>{crumb.label}</a>
                  <Icon name="chevron-right" size={13} />
                </li>
              ))}
              <li aria-current="page">{title}</li>
            </ol>
          </nav>
        )}
        <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)" }}>
          <h1 className="k-page-title">{title}</h1>
          {status}
        </div>
        {description !== undefined && <p className="k-page-sub">{description}</p>}
      </div>
      {actions !== undefined && <div className="k-page-head__actions">{actions}</div>}
    </header>
  );
}
