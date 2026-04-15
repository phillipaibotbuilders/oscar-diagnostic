import { useSearch, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ArrowRight } from "lucide-react";

// ─── Decision page ─────────────────────────────────────────────────────────────
//
// Sits between the OSCAR report commercial CTAs and the booking page.
// Receives query params from the report bridge:
//   source     — "oscar_report"
//   intent     — execution_sprint | guided_sprint | guided_walkthrough | full_implementation
//   report_id  — numeric conversation id
//   route      — lane key (LANE_1 / GUIDED / FULL_IMPLEMENTATION) where applicable
//   focus      — canonical Pillar 1 focus: CAPTURE | CONTROL | SENSE (when derivable)
//
// Threads report_id and focus forward to the booking page.
// If focus is absent, it is simply omitted — no broken state.

export default function ExecutionSprintDecide() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const reportId = params.get("report_id");
  const focus = params.get("focus");

  // Report link — only constructable when report_id is present
  const reportRoute = reportId ? `/report/${reportId}` : null;

  // Booking destination — carry report_id and focus forward
  const bookingParams = new URLSearchParams();
  if (reportId) bookingParams.set("report_id", reportId);
  if (focus) bookingParams.set("focus", focus);
  const bookingQuery = bookingParams.toString();
  const bookingPath = `/execution-sprint/book${bookingQuery ? `?${bookingQuery}` : ""}`;

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-[680px] px-6">

        {/* ── Hero ──────────────────────────────────────────────────────────── */}
        <div className="pt-14 pb-10 border-b border-border/50">
          <h1
            className="text-3xl font-display font-semibold text-foreground tracking-tight mb-3"
            data-testid="text-decide-heading"
          >
            Execution Sprint
          </h1>
          <p
            className="text-base text-muted-foreground leading-relaxed"
            data-testid="text-decide-subheading"
          >
            Your diagnostic is complete. The next step is whether you want to
            act on the constraint identified alone, or with structured support.
          </p>
        </div>

        {/* ── What it is ────────────────────────────────────────────────────── */}
        <section
          className="py-8 border-b border-border/50"
          data-testid="section-decide-what"
        >
          <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground mb-4">
            What the Execution Sprint provides
          </h2>
          <p className="text-sm text-foreground/80 leading-relaxed mb-4">
            A focused implementation step for organisations that do not want the
            diagnostic to remain theoretical.
          </p>
          <ul className="space-y-2.5">
            {[
              "One clarified operational priority",
              "One agreed direction connected to your diagnostic",
              "One defined first implementation step",
            ].map((item, i) => (
              <li
                key={i}
                className="flex items-start gap-2.5 text-sm text-foreground/70"
                data-testid={`text-decide-item-${i}`}
              >
                <span className="mt-2 w-1 h-1 rounded-full bg-muted-foreground shrink-0" />
                {item}
              </li>
            ))}
          </ul>
        </section>

        {/* ── What it is not ────────────────────────────────────────────────── */}
        <section
          className="py-8 border-b border-border/50"
          data-testid="section-decide-scope"
        >
          <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground mb-4">
            Scope
          </h2>
          <p className="text-sm text-foreground/80 leading-relaxed">
            This is a single, contained working session. There is no ongoing
            commitment and no further obligation beyond the Sprint itself.
          </p>
        </section>

        {/* ── Primary CTA ───────────────────────────────────────────────────── */}
        <div className="py-8 border-b border-border/50" data-testid="section-decide-cta">
          <Link href={bookingPath}>
            <Button
              size="lg"
              className="w-full sm:w-auto gap-2"
              data-testid="button-decide-proceed"
            >
              Secure your Execution Sprint
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
          <p className="mt-3 text-xs text-muted-foreground">
            The next page confirms the scope and leads to booking.
          </p>
        </div>

        {/* ── Secondary actions ─────────────────────────────────────────────── */}
        <div
          className="pt-6 pb-10 flex flex-col sm:flex-row gap-3"
          data-testid="section-decide-secondary"
        >
          {reportRoute ? (
            <Link href={reportRoute}>
              <Button
                variant="ghost"
                className="gap-2 text-muted-foreground hover:text-foreground"
                data-testid="link-decide-return-report"
              >
                <ArrowLeft className="w-4 h-4" />
                Return to my report
              </Button>
            </Link>
          ) : (
            <Link href="/">
              <Button
                variant="ghost"
                className="gap-2 text-muted-foreground hover:text-foreground"
                data-testid="link-decide-return-home"
              >
                <ArrowLeft className="w-4 h-4" />
                Return home
              </Button>
            </Link>
          )}
        </div>

      </div>
    </div>
  );
}
