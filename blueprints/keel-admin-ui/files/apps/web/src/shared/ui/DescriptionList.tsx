import "./admin-ui.css";
import type { ReactNode } from "react";

export interface DescriptionListProps {
  title: string;
  items: readonly { label: string; value: ReactNode }[];
  actions?: ReactNode;
}

/** Label/value pairs in a detail card. A missing value is written as "—". */
export function DescriptionList({ title, items, actions }: DescriptionListProps) {
  return (
    <section className="k-card">
      <div className="k-card__head">
        <h2 className="k-card__title">{title}</h2>
        {actions}
      </div>
      <div className="k-card__body">
        <dl className="k-dl">
          {items.map((item) => (
            <div key={item.label} style={{ display: "contents" }}>
              <dt>{item.label}</dt>
              <dd>{item.value ?? <span className="k-muted">—</span>}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
