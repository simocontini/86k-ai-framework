import "./admin-ui.css";
import { DropdownMenu } from "radix-ui";
import { Icon } from "./Icon.tsx";
import { getMessages } from "./messages.ts";
import type { SortDirection } from "./types.ts";

export interface SortMenuProps {
  column: { label: string; kind: "text" | "number" | "date" };
  direction: SortDirection | null;
  onChange: (direction: SortDirection | null) => void;
}

/** Sort options of one column header: ascending, descending, clear. One sort per table. */
export function SortMenu({ column, direction, onChange }: SortMenuProps) {
  const messages = getMessages();
  const [ascendingHint, descendingHint] = messages.sortHints[column.kind];
  const isSorted = direction !== null;
  const arrow = direction === "asc" ? "arrow-up" : direction === "desc" ? "arrow-down" : "arrow-up-down";
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button type="button" className={isSorted ? "k-th-btn is-sorted" : "k-th-btn"}>
          {column.label}
          <span className={isSorted ? "k-sort-on" : "k-sort-idle"}>
            <Icon name={arrow} size={13} />
          </span>
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className="k-menu" align={column.kind === "number" ? "end" : "start"} sideOffset={4} style={{ zIndex: "var(--z-menu)" }}>
          <DropdownMenu.Label className="k-menu__label">{messages.sortBy(column.label)}</DropdownMenu.Label>
          <DropdownMenu.RadioGroup value={direction ?? ""} onValueChange={(value) => onChange(value as SortDirection)}>
            <DropdownMenu.RadioItem value="asc" className={direction === "asc" ? "k-menu__item is-active" : "k-menu__item"}>
              {messages.ascending}
              <span className="k-menu__hint">{ascendingHint}</span>
            </DropdownMenu.RadioItem>
            <DropdownMenu.RadioItem value="desc" className={direction === "desc" ? "k-menu__item is-active" : "k-menu__item"}>
              {messages.descending}
              <span className="k-menu__hint">{descendingHint}</span>
            </DropdownMenu.RadioItem>
          </DropdownMenu.RadioGroup>
          <DropdownMenu.Separator className="k-menu__sep" />
          <DropdownMenu.Item className="k-menu__item" disabled={!isSorted} onSelect={() => onChange(null)}>
            {messages.clearSort}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
