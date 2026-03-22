import type { AmbientSupportVM } from "@/lib/workspace-view-model";

const TONE_BORDER: Record<string, string> = {
  confident: "border-l-primary/60",
  grounded: "border-l-amber-400/60",
  supportive: "border-l-slate-400/60",
  neutral: "border-l-border",
};

const TONE_EYEBROW: Record<string, string> = {
  confident: "text-primary/70",
  grounded: "text-amber-600/80",
  supportive: "text-slate-500",
  neutral: "text-muted-foreground",
};

const TONE_EYEBROW_LABEL: Record<string, string> = {
  confident: "Next step",
  grounded: "What matters now",
  supportive: "Where this leads",
  neutral: "Report available",
};

interface Props {
  vm: AmbientSupportVM;
}

export function AmbientSupportPanel({ vm }: Props) {
  const borderClass = TONE_BORDER[vm.tone] ?? TONE_BORDER.neutral;
  const eyebrowColor = TONE_EYEBROW[vm.tone] ?? TONE_EYEBROW.neutral;
  const eyebrowLabel = TONE_EYEBROW_LABEL[vm.tone] ?? "Note";

  return (
    <div
      className={`rounded-xl border border-border/60 border-l-4 ${borderClass} bg-card shadow-sm overflow-hidden`}
      data-testid="panel-ambient-support"
    >
      <div className="px-5 py-5">
        <p className={`text-[10px] font-semibold uppercase tracking-widest mb-2 ${eyebrowColor}`}>
          {eyebrowLabel}
        </p>
        <p
          className="text-sm font-display font-medium text-foreground leading-snug mb-3"
          data-testid="text-ambient-headline"
        >
          {vm.headline}
        </p>
        <p
          className="text-sm text-muted-foreground leading-relaxed"
          data-testid="text-ambient-body"
        >
          {vm.body}
        </p>
      </div>
    </div>
  );
}
