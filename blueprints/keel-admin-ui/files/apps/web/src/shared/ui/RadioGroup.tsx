import "./admin-ui.css";
export interface RadioGroupProps<V extends string = string> {
  legend: string;
  name: string;
  value: V;
  options: readonly { value: V; label: string; help?: string }[];
  onChange: (value: V) => void;
}

/** Exclusive choice among a few options, as native radios in a fieldset. */
export function RadioGroup<V extends string>({ legend, name, value, options, onChange }: RadioGroupProps<V>) {
  return (
    <fieldset className="k-fieldset">
      <legend>{legend}</legend>
      {options.map((option) => (
        <label key={option.value} className="k-choice">
          <input className="k-radio" type="radio" name={name} value={option.value} checked={option.value === value} onChange={() => onChange(option.value)} />
          <span className="k-choice__text">
            {option.label}
            {option.help !== undefined && <span className="k-choice__help">{option.help}</span>}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
