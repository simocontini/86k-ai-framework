import "./admin-ui.css";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { Icon } from "./Icon.tsx";
import { Tooltip } from "./Tooltip.tsx";
import type { IconName } from "./types.ts";

export interface NavItem {
  icon: IconName;
  label: string;
  href: string;
  count?: number;
  active?: boolean;
}

export interface NavGroup {
  label?: string;
  items: readonly NavItem[];
}

export interface SidebarProps {
  ariaLabel: string;
  groups: readonly NavGroup[];
  collapsed?: boolean;
  footer?: ReactNode;
}

/** One navigation link; icon only with a tooltip when the sidebar is collapsed. */
function NavLink({ item, isCollapsed }: { item: NavItem; isCollapsed: boolean }) {
  const link = (
    <Link className="k-nav-item" to={item.href} aria-current={item.active === true ? "page" : undefined} aria-label={isCollapsed ? item.label : undefined}>
      <Icon name={item.icon} />
      {!isCollapsed && item.label}
      {!isCollapsed && item.count !== undefined && <span className="k-nav-item__count">{item.count}</span>}
    </Link>
  );
  return isCollapsed ? <Tooltip content={item.label} side="right">{link}</Tooltip> : link;
}

/** Navigation only: no working context, no actions. At most about five groups and fifteen items. */
export function Sidebar({ ariaLabel, groups, collapsed = false, footer }: SidebarProps) {
  return (
    <nav className="k-sidebar" aria-label={ariaLabel} style={collapsed ? { width: "var(--sidebar-collapsed)" } : undefined}>
      {groups.map((group, index) => (
        <div key={group.label ?? index} className="k-nav-group">
          {group.label !== undefined && !collapsed && <div className="k-nav-label">{group.label}</div>}
          {group.items.map((item) => (
            <NavLink key={item.href} item={item} isCollapsed={collapsed} />
          ))}
        </div>
      ))}
      {footer !== undefined && <div className="k-sidebar__foot">{footer}</div>}
    </nav>
  );
}
