import "./admin-ui.css";
export interface KpiItem {
  label: string;
  value: string;
  of?: string;
  note?: string;
  delta?: { value: string; direction: "up" | "down" };
  tone?: "default" | "warning";
  /** Share from 0 to 1 for the mini bar. */
  progress?: number;
}

export interface KpiStripProps {
  items: readonly KpiItem[];
}

const BAR_SEGMENTS = 10;

/**
 * Renders the mini progress bar as ten segments.
 * @param progress share from 0 to 1
 * @returns segments, the first ones marked as filled
 */
function ProgressBar({ progress }: { progress: number }) {
  const filled = Math.round(Math.min(Math.max(progress, 0), 1) * BAR_SEGMENTS);
  return (
    <span className="k-kpi__bar" aria-hidden="true">
      {Array.from({ length: BAR_SEGMENTS }, (_, index) => (
        <span key={index} className={index < filled ? "on" : undefined} />
      ))}
    </span>
  );
}

/** Key figures at the top of an overview or list. Values come from the server and are mono. */
export function KpiStrip({ items }: KpiStripProps) {
  return (
    <dl className="k-kpis">
      {items.map((item) => (
        <div key={item.label} className="k-kpi">
          <dt className="k-kpi__label">{item.label}</dt>
          <dd className={item.tone === "warning" ? "k-kpi__value k-kpi__value--warn" : "k-kpi__value"} style={{ margin: 0 }}>
            {item.value}
            {item.of !== undefined && <span className="k-kpi__of"> / {item.of}</span>}
          </dd>
          {item.delta && <dd className={`k-kpi__delta k-kpi__delta--${item.delta.direction}`} style={{ margin: 0 }}>{item.delta.direction === "up" ? "↑" : "↓"} {item.delta.value}</dd>}
          {item.note !== undefined && <dd className="k-kpi__note" style={{ margin: 0 }}>{item.note}</dd>}
          {item.progress !== undefined && <dd style={{ margin: 0 }}><ProgressBar progress={item.progress} /></dd>}
        </div>
      ))}
    </dl>
  );
}
