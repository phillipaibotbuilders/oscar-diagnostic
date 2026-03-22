import type { ExecutionPriorityVM } from "@/lib/workspace-view-model";

// Outcome A = teal/primary, B = amber, C = slate
const OUTCOME_ACCENT: Record<string, { badge: string; step: string; dot: string }> = {
  A: {
    badge: "bg-primary/10 text-primary border-primary/20",
    step: "bg-primary/8",
    dot: "bg-primary",
  },
  B: {
    badge: "bg-amber-50 text-amber-700 border-amber-200",
    step: "bg-amber-50/60",
    dot: "bg-amber-500",
  },
  C: {
    badge: "bg-slate-100 text-slate-600 border-slate-200",
    step: "bg-slate-50",
    dot: "bg-slate-400",
  },
};

interface Props {
  vm: ExecutionPriorityVM;
}

export function ExecutionPriorityBlock({ vm }: Props) {
  const accent = OUTCOME_ACCENT[vm.outcome] ?? OUTCOME_ACCENT.A;

  return (
    <div
      className="rounded-xl border border-border/60 bg-card shadow-sm overflow-hidden"
      data-testid="block-execution-priority"
    >
      {/* EP header */}
      <div className="px-6 pt-6 pb-5 border-b border-border/40">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-1.5">
              Execution Priority
            </p>
            <h2
              className="text-2xl font-display font-semibold text-foreground tracking-tight"
              data-testid="text-ep-label"
            >
              {vm.label}
            </h2>
            <p className="text-sm text-muted-foreground mt-1 leading-relaxed" data-testid="text-ep-sublabel">
              {vm.sublabel}
            </p>
          </div>

          <div className="flex flex-col items-end gap-2 flex-shrink-0">
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${accent.badge}`}
              data-testid="badge-ep-outcome"
            >
              Outcome {vm.outcome}
            </span>
            {vm.isTerminal && (
              <span
                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold border bg-muted text-muted-foreground border-border/40"
                data-testid="badge-ep-terminal"
              >
                Session closed
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Pathway — same visual container */}
      <div className="px-6 py-5" data-testid="block-ep-pathway">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-4">
          Practical Pathway
        </p>

        <div className="space-y-3">
          {vm.pathway.map((step) => (
            <div
              key={step.index}
              className={`flex gap-4 p-3.5 rounded-lg ${accent.step}`}
              data-testid={`step-pathway-${step.index}`}
            >
              {/* Step number */}
              <div className="flex-shrink-0 w-7 h-7 rounded-full bg-background border border-border/60 flex items-center justify-center">
                <span className="text-[11px] font-semibold text-muted-foreground tabular-nums">
                  {String(step.index).padStart(2, "0")}
                </span>
              </div>

              {/* Step content */}
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground leading-snug">{step.label}</p>
                <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{step.sublabel}</p>
              </div>

              {/* Active dot */}
              <div className="flex-shrink-0 self-start mt-2">
                <div className={`w-1.5 h-1.5 rounded-full ${accent.dot} opacity-50`} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
