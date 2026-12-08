import "./admin-ui.css";
export interface AvatarProps {
  initials: string;
  shape?: "circle" | "square";
  tone?: "default" | "accent";
}

/** Initials of a person or entity on `avatar-bg`. Decorative: the name is always written next to it. */
export function Avatar({ initials, shape = "circle", tone = "default" }: AvatarProps) {
  const classes = ["k-avatar", shape === "square" ? "k-avatar--square" : "", tone === "accent" ? "k-avatar--accent" : ""];
  return (
    <span className={classes.filter(Boolean).join(" ")} aria-hidden="true">
      {initials}
    </span>
  );
}
