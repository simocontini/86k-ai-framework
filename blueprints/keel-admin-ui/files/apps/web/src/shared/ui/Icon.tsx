import "./admin-ui.css";
import { DynamicIcon } from "lucide-react/dynamic";
import type { IconName } from "./types.ts";

export interface IconProps {
  name: IconName;
  size?: number;
}

/** Lucide icon with the design system stroke (1.75), coloured by `currentColor` and hidden from assistive technology. */
export function Icon({ name, size = 16 }: IconProps) {
  return <DynamicIcon name={name} size={size} strokeWidth={1.75} aria-hidden="true" focusable="false" />;
}
