import "./admin-ui.css";
import type { ReactNode } from "react";
import type { Tone } from "./types.ts";

export interface StatusBadgeProps {
  /** `missing` marks data that blocks an operation. */
  tone: Tone | "missing";
  children: ReactNode;
}

/** Status as dot + word: colour is never the only signal. */
export function StatusBadge({ tone, children }: StatusBadgeProps) {
  return (
    <span className={`k-badge k-badge--${tone}`}>
      {tone !== "missing" && <span className="k-badge__dot" aria-hidden="true" />}
      {children}
    </span>
  );
}
