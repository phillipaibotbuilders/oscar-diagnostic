import type { ReturnContext, ReturnStateType, TimeBand } from "@/lib/workspace-view-model";

const STATE_STYLES: Record<ReturnStateType, { container: string; eyebrowColor: string; eyebrow: string }> = {
  riley_active: {
    container: "bg-primary/5 border border-primary/20",
    eyebrowColor: "text-primary/70",
    eyebrow: "Session active",
  },
  riley_terminal: {
    container: "bg-muted/30 border border-border/40",
    eyebrowColor: "text-muted-foreground/70",
    eyebrow: "Session closed",
  },
  no_riley_state: {
    container: "bg-muted/20 border border-border/30",
    eyebrowColor: "text-muted-foreground/60",
    eyebrow: "Report available",
  },
  no_ep_legacy: {
    container: "bg-muted/20 border border-border/30",
    eyebrowColor: "text-muted-foreground/60",
    eyebrow: "Report available",
  },
};

interface Props {
  vm: ReturnContext;
}

export function ReturnContextBanner({ vm }: Props) {
  const styles = STATE_STYLES[vm.type];

  return (
    <div
      className={`rounded-lg px-5 py-4 ${styles.container}`}
      data-testid="banner-return-context"
      data-return-state={vm.type}
      data-time-band={vm.timeBand ?? "none"}
    >
      <p className={`text-[10px] font-semibold uppercase tracking-widest mb-1.5 ${styles.eyebrowColor}`}>
        {styles.eyebrow}
      </p>
      <p
        className="text-sm font-display font-medium text-foreground/90 leading-snug mb-1"
        data-testid="text-return-headline"
      >
        {vm.headline}
      </p>
      <p
        className="text-xs text-muted-foreground leading-relaxed"
        data-testid="text-return-body"
      >
        {vm.body}
      </p>
    </div>
  );
}
