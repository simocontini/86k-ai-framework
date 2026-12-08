import "./admin-ui.css";
export interface SkeletonProps {
  shape?: "line" | "circle" | "block";
  width?: number | string;
  height?: number | string;
}

/** Placeholder with the shape of the content, for loads longer than one second. */
export function Skeleton({ shape = "line", width, height }: SkeletonProps) {
  const className = shape === "circle" ? "k-skel k-skel--circle" : "k-skel";
  const blockHeight = shape === "block" ? (height ?? 96) : height;
  return <span className={className} style={{ width, height: blockHeight }} aria-hidden="true" />;
}
