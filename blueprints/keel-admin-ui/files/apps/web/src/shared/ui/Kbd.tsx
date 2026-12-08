import "./admin-ui.css";
import type { ReactNode } from "react";

/** Keyboard shortcut chip. */
export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="k-kbd">{children}</kbd>;
}
