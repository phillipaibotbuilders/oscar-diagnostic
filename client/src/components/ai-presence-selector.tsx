import { Zap, FlaskConical, Activity } from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Client AI-Use Self-Assessment ────────────────────────────────────────────
//
// client_ai_use_self_assessment is a pre-diagnostic client perception signal. It
// is non-causal and must not determine scoring, routing, lane classification,
// report assembly, eligibility, or final AI adoption / participant-state
// classification. It may be referenced after diagnostic completion only as a
// contrast point between client self-perception and diagnostic evidence.
//
// Canonical name: client_ai_use_self_assessment
//
// This value MUST NOT be treated as, or confused with, any final OSCAR output:
//   • NOT lane_classification (OPERATIONAL / STRATEGIC / GOVERNANCE / CRISIS)
//   • NOT ai_adoption_classification
//       (HUMAN_ONLY_NO_AI / SHADOW_AI_UNCONTROLLED /
//        AI_ASSISTED_HUMAN_LED / AI_EMBEDDED_UNGOVERNED)
//
// The final AI adoption / participant-state classification is determined only
// after the complete OSCAR Diagnostic has been evaluated by Vortex Runtime.
// This answer may later be used for contrast ("your starting view was X;
// the diagnostic evidence indicates Y") but it is non-causal: it does not
// determine scoring, lane, or any final report classification.

export type AiPresenceLevel = "NONE" | "EXPERIMENTAL" | "ACTIVE";

interface AiPresenceOption {
  level: AiPresenceLevel;
  label: string;
  description: string;
  icon: React.ReactNode;
}

const OPTIONS: AiPresenceOption[] = [
  {
    level: "NONE",
    label: "None",
    description: "AI is not currently used anywhere in the business",
    icon: <Zap className="w-4 h-4" />,
  },
  {
    level: "EXPERIMENTAL",
    label: "Experimental",
    description: "Some AI tools are being tried but nothing systematic yet",
    icon: <FlaskConical className="w-4 h-4" />,
  },
  {
    level: "ACTIVE",
    label: "Active",
    description: "AI is actively deployed in business operations",
    icon: <Activity className="w-4 h-4" />,
  },
];

interface AiPresenceSelectorProps {
  value: AiPresenceLevel | null;
  onChange: (level: AiPresenceLevel) => void;
  disabled?: boolean;
}

export function AiPresenceSelector({ value, onChange, disabled }: AiPresenceSelectorProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" data-testid="ai-presence-selector">
      {OPTIONS.map(({ level, label, description, icon }) => {
        const selected = value === level;
        return (
          <button
            key={level}
            type="button"
            onClick={() => !disabled && onChange(level)}
            disabled={disabled}
            data-testid={`gate-option-${level.toLowerCase()}`}
            className={cn(
              "group flex flex-col items-start gap-2 rounded-xl border px-4 py-4 text-left transition-all duration-150",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
              selected
                ? "border-primary bg-primary/8 shadow-sm"
                : "border-border/60 bg-background hover:border-primary/50 hover:bg-primary/5 hover:shadow-sm",
              disabled && "opacity-50 cursor-not-allowed pointer-events-none"
            )}
          >
            <span
              className={cn(
                "flex items-center gap-2 font-semibold text-sm transition-colors",
                selected ? "text-primary" : "text-foreground group-hover:text-primary"
              )}
            >
              <span
                className={cn(
                  "transition-colors",
                  selected ? "text-primary" : "text-muted-foreground group-hover:text-primary"
                )}
              >
                {icon}
              </span>
              {label}
            </span>
            <span className="text-xs text-muted-foreground leading-relaxed">{description}</span>
          </button>
        );
      })}
    </div>
  );
}
