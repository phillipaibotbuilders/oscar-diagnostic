import { Clock, CheckCircle2, Circle } from "lucide-react";
import type { StateAnchorVM } from "@/lib/workspace-view-model";

interface Props {
  vm: StateAnchorVM;
}

const OUTCOME_LABEL: Record<string, string> = {
  A: "Execute Now",
  B: "Stabilise First",
  C: "Define First",
};

export function StateAnchorPanel({ vm }: Props) {
  return (
    <div
      className="rounded-xl border border-border/60 bg-card shadow-sm overflow-hidden"
      data-testid="panel-state-anchor"
    >
      <div className="px-5 pt-4 pb-3 border-b border-border/40">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          Session State
        </p>
      </div>

      <div className="px-5 py-4 space-y-4">
        {/* Outcome */}
        {vm.outcome && (
          <Row
            label="Execution priority"
            value={
              <span className="font-medium text-foreground">
                Outcome {vm.outcome}
                {OUTCOME_LABEL[vm.outcome] && (
                  <span className="text-muted-foreground font-normal"> — {OUTCOME_LABEL[vm.outcome]}</span>
                )}
              </span>
            }
            testId="state-outcome"
          />
        )}

        {/* Current state */}
        <Row
          label="Current state"
          value={
            <span className="text-foreground font-medium break-words leading-snug">
              {vm.readableState}
            </span>
          }
          testId="state-current"
        />

        {/* Last choice */}
        {vm.latestChoice && (
          <Row
            label="Last choice"
            value={
              <span className="font-medium text-foreground">
                Option {vm.latestChoice}
              </span>
            }
            testId="state-choice"
          />
        )}

        {/* Terminal / Active */}
        <Row
          label="Status"
          value={
            vm.isTerminal ? (
              <span className="inline-flex items-center gap-1.5 text-muted-foreground" data-testid="state-terminal-badge">
                <CheckCircle2 className="w-3.5 h-3.5 text-muted-foreground/60" />
                Session closed
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-primary" data-testid="state-active-badge">
                <Circle className="w-3 h-3 fill-primary/30 text-primary" />
                Active
              </span>
            )
          }
          testId="state-status"
        />

        {/* Updated at */}
        <div className="flex items-center gap-1.5 pt-1 text-[11px] text-muted-foreground/60">
          <Clock className="w-3 h-3 flex-shrink-0" />
          <span data-testid="state-updated-at">Updated {vm.updatedAt}</span>
        </div>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  testId,
}: {
  label: string;
  value: React.ReactNode;
  testId: string;
}) {
  return (
    <div data-testid={`row-${testId}`}>
      <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60 mb-0.5">
        {label}
      </p>
      <div className="text-sm">{value}</div>
    </div>
  );
}
