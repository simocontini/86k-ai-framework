import "./admin-ui.css";
import { useId } from "react";
import { Icon } from "./Icon.tsx";

export interface SearchFieldProps {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}

/** Search in a table toolbar. The label is visually hidden but always present. */
export function SearchField({ label, placeholder, value, onChange }: SearchFieldProps) {
  const id = useId();
  return (
    <div className="k-search">
      <Icon name="search" size={15} />
      <label htmlFor={id} className="k-sr">
        {label}
      </label>
      <input id={id} type="search" value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}
