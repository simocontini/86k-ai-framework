import "./admin-ui.css";
import { DropdownMenu } from "radix-ui";
import type { ReactNode } from "react";
import { Icon } from "./Icon.tsx";
import type { MenuEntry } from "./types.ts";

export type { MenuEntry };

export interface MenuProps {
  /** A focusable element, usually an IconButton or a Button. */
  trigger: ReactNode;
  ariaLabel: string;
  items: readonly MenuEntry[];
  align?: "start" | "end";
}

/**
 * Renders one menu entry.
 * @param entry item, separator or group label
 * @param index position, used as key
 * @returns the menu element
 */
export function renderMenuEntry(entry: MenuEntry, index: number) {
  if (entry.kind === "separator") return <DropdownMenu.Separator key={index} className="k-menu__sep" />;
  if (entry.kind === "label") return <DropdownMenu.Label key={index} className="k-menu__label">{entry.label}</DropdownMenu.Label>;
  return (
    <DropdownMenu.Item
      key={index}
      className={entry.tone === "danger" ? "k-menu__item k-menu__item--danger" : "k-menu__item"}
      disabled={entry.disabled}
      onSelect={entry.onSelect}
    >
      {entry.icon && <Icon name={entry.icon} />}
      {entry.label}
      {entry.shortcut !== undefined && <span className="k-menu__hint">{entry.shortcut}</span>}
    </DropdownMenu.Item>
  );
}

/** Action menu (`role="menu"`): arrows move, Esc closes and focus returns to the trigger. */
export function Menu({ trigger, ariaLabel, items, align = "end" }: MenuProps) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className="k-menu" aria-label={ariaLabel} align={align} sideOffset={4} style={{ zIndex: "var(--z-menu)" }}>
          {items.map(renderMenuEntry)}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
