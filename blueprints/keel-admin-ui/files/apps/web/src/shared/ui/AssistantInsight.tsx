import "./admin-ui.css";
import type { ReactNode } from "react";
import { Button } from "./Button.tsx";
import { Icon } from "./Icon.tsx";
import { getMessages } from "./messages.ts";

export interface AssistantInsightProps {
  title: string;
  children: ReactNode;
  action: { label: string; onClick: () => void };
  onDismiss: () => void;
}

/** What the assistant found, why it matters and what to do. Only from verifiable data, never automatic actions. */
export function AssistantInsight({ title, children, action, onDismiss }: AssistantInsightProps) {
  const messages = getMessages();
  return (
    <section className="k-assist" aria-label={messages.assistant}>
      <span className="k-assist__icon">
        <Icon name="sparkles" size={18} />
      </span>
      <div className="k-assist__body">
        <span className="k-assist__eyebrow">{messages.assistant}</span>
        <span className="k-assist__title">{title}</span>
        <span className="k-assist__text">{children}</span>
      </div>
      <div className="k-assist__actions">
        <Button variant="ghost" size="sm" onClick={onDismiss}>
          {messages.dismiss}
        </Button>
        <Button variant="accent" size="sm" onClick={action.onClick}>
          {action.label}
        </Button>
      </div>
    </section>
  );
}
