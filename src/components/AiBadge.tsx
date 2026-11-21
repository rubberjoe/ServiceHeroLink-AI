import { Sparkles } from "lucide-react";

/** The one mark used for AI everywhere on the site. Non-AI features never get it. */
export function AiBadge({ label = "AI", className = "", title }: { label?: string; className?: string; title?: string }) {
  return (
    <span className={`ai-chip ${className}`} title={title ?? "Powered by AI"}>
      <Sparkles className="h-3 w-3" aria-hidden="true" />
      {label}
    </span>
  );
}

/** A section powered by AI: gradient border, soft glow and an AI label. */
export function AiPanel({ children, label = "AI-powered", className = "", as: Tag = "section" }: { children: React.ReactNode; label?: string; className?: string; as?: "section" | "div" }) {
  return (
    <Tag className={`ai-surface ${className}`}>
      <AiBadge label={label} className="ai-panel-label" />
      {children}
    </Tag>
  );
}
