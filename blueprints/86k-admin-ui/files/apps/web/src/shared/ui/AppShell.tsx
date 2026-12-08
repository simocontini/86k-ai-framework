import "./admin-ui.css";
import type { ReactNode } from "react";

export interface AppShellProps {
  topbar: ReactNode;
  sidebar: ReactNode;
  /** Page content: one pattern among list, detail, form, settings, dashboard. */
  children: ReactNode;
  /** Collapsed sidebar: icons only. */
  collapsed?: boolean;
}

/** Composition of an admin page: Topbar and Sidebar on the shell background, content on a rounded panel. */
export function AppShell({ topbar, sidebar, children, collapsed = false }: AppShellProps) {
  return (
    <div className="k-shell" style={{ minHeight: "100dvh", gridTemplateColumns: collapsed ? "var(--sidebar-collapsed) 1fr" : undefined }}>
      {topbar}
      {sidebar}
      <div className="k-shell__main">
        <main className="k-panel">
          <div className="k-panel__inner">{children}</div>
        </main>
      </div>
    </div>
  );
}
