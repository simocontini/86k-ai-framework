/** Shared button of the example (UI-3): features compose it instead of a raw <button>. */
import type { ReactNode } from "react";

/** Label, state and action of the button. */
export interface ButtonProps {
  children: ReactNode;
  disabled?: boolean;
  onClick: () => void;
}

/** Renders a type="button" control. */
export function Button({ children, disabled = false, onClick }: ButtonProps) {
  return <button type="button" disabled={disabled} onClick={onClick}>{children}</button>;
}
