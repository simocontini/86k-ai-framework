/**
 * Prop contracts shared by the Keel Admin UI components (docs/design-system/components/index.d.ts).
 * Icons are Lucide names, loaded on demand.
 */
import type { IconName } from "lucide-react/dynamic";
import type { ReactNode } from "react";

export type { IconName };
export type Tone = "success" | "warning" | "info" | "danger" | "neutral";
export type SortDirection = "asc" | "desc";
export type ThemePreference = "light" | "dark" | "system";
export type PageSize = 25 | 50 | 100;

export interface Noun {
  one: string;
  many: string;
}

export interface SortState {
  columnId: string;
  direction: SortDirection;
}

export type MenuEntry =
  | { kind?: "item"; label: string; icon?: IconName; shortcut?: string; tone?: "danger"; disabled?: boolean; onSelect: () => void }
  | { kind: "separator" }
  | { kind: "label"; label: string };

export interface PaginationProps {
  page: number;
  pageSize: PageSize;
  total?: number;
  hasNext: boolean;
  noun: Noun;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: PageSize) => void;
}

export interface Slot {
  children?: ReactNode;
}

export interface ToastOptions {
  tone?: "success" | "danger" | "neutral";
  /** What happened to which object: "Utente eliminato". */
  message: string;
  /** Offer "Annulla" when the action can be undone. */
  action?: { label: string; onClick: () => void };
  /** Milliseconds; 5000 by default, 8000 with an action. */
  duration?: number;
}
