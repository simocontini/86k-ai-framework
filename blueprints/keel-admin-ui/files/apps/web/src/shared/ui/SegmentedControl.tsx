import "./admin-ui.css";
import { Icon } from "./Icon.tsx";
import type { IconName } from "./types.ts";

export interface SegmentOption<V extends string = string> {
  value: V;
  label?: string;
  count?: number;
  icon?: IconName;
}

export interface SegmentedControlProps<V extends string = string> {
  options: readonly SegmentOption<V>[];
  value: V;
  onChange: (value: V) => void;
  ariaLabel: string;
  /** `tablist` for quick filters, `radiogroup` for an exclusive choice. */
  role?: "tablist" | "radiogroup";
}

/** Rail with 2–5 options: quick filters with counts, or an exclusive choice. */
export function SegmentedControl<V extends string>({ options, value, onChange, ariaLabel, role = "tablist" }: SegmentedControlProps<V>) {
  const itemRole = role === "tablist" ? "tab" : "radio";
  const stateAttribute = role === "tablist" ? "aria-selected" : "aria-checked";
  return (
    <div className="k-seg" role={role} aria-label={ariaLabel}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role={itemRole}
          {...{ [stateAttribute]: option.value === value }}
          aria-label={option.label === undefined ? option.value : undefined}
          className={option.label === undefined ? "k-seg__opt k-seg__opt--icon" : "k-seg__opt"}
          onClick={() => onChange(option.value)}
        >
          {option.icon && <Icon name={option.icon} size={15} />}
          {option.label}
          {option.count !== undefined && <span className="k-seg__count">{option.count}</span>}
        </button>
      ))}
    </div>
  );
}
