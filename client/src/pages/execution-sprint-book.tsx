import { Link, useSearch } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowLeft, CheckSquare } from "lucide-react";

// ─── Booking URL ──────────────────────────────────────────────────────────────
// Replace this value when the Square / Calendly link is confirmed.
const BOOKING_URL = "https://REPLACE_WITH_SQUARE_OR_CALENDLY";

// ─── Sub-components ───────────────────────────────────────────────────────────

function HeroSection() {
  return (
    <div className="pt-14 pb-10 border-b border-border/50">
      <h1
        className="text-3xl font-display font-semibold text-foreground tracking-tight mb-3"
        data-testid="text-book-heading"
      >
        Secure your Execution Sprint
      </h1>
      <p
        className="text-base text-muted-foreground leading-relaxed"
        data-testid="text-book-subheading"
      >
        You've chosen to move forward with a structured first step. This page
        finalises that decision.
      </p>
    </div>
  );
}

interface SectionProps {
  title: string;
  children: React.ReactNode;
  testId?: string;
}

function Section({ title, children, testId }: SectionProps) {
  return (
    <section className="py-8 border-b border-border/50" data-testid={testId}>
      <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground mb-4">
        {title}
      </h2>
      {children}
    </section>
  );
}

function SummaryCard() {
  const items = [
    "One focused session",
    "One clear operational priority",
    "One agreed direction",
    "One defined first implementation step",
  ];

  return (
    <div
      className="rounded-lg border border-border bg-card p-6"
      data-testid="card-sprint-summary"
    >
      <p className="text-sm font-semibold text-foreground mb-4">
        Execution Sprint
      </p>
      <ul className="space-y-2.5 mb-5">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-2.5 text-sm text-foreground/80">
            <CheckSquare
              className="w-4 h-4 mt-0.5 shrink-0 text-muted-foreground"
              data-testid={`icon-check-${i}`}
            />
            <span>{item}</span>
          </li>
        ))}
      </ul>
      <p
        className="text-xs text-muted-foreground border-t border-border/50 pt-4"
        data-testid="text-sprint-duration"
      >
        Delivered as a structured working session
      </p>
    </div>
  );
}

function PricingBlock() {
  return (
    <div className="py-2" data-testid="block-pricing">
      <p
        className="text-2xl font-display font-semibold text-foreground tracking-tight mb-1.5"
        data-testid="text-pricing-range"
      >
        £750 – £975
      </p>
      <p
        className="text-sm text-muted-foreground mb-1"
        data-testid="text-pricing-subtext"
      >
        Final scope confirmed before session begins
      </p>
      <p
        className="text-xs text-muted-foreground/70"
        data-testid="text-pricing-clarifier"
      >
        Pricing depends on complexity and organisational scope
      </p>
    </div>
  );
}

function CTASection() {
  function handleBooking() {
    window.open(BOOKING_URL, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="py-8 border-b border-border/50" data-testid="section-cta">
      <Button
        size="lg"
        className="w-full sm:w-auto"
        onClick={handleBooking}
        data-testid="button-continue-booking"
      >
        Continue to booking and payment →
      </Button>
    </div>
  );
}

function NoteBlock() {
  return (
    <div
      className="py-6 border-b border-border/50"
      data-testid="block-trust-note"
    >
      <p className="text-sm text-muted-foreground leading-relaxed">
        This is a structured, one-step engagement.
        <br />
        You are not committing to anything beyond this Sprint.
      </p>
    </div>
  );
}

function SecondaryLinks() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const reportId = params.get("report_id");

  // Construct the correct report route when a report_id was carried forward.
  // Falls back to the landing page when no id is available.
  const reportRoute = reportId ? `/report/${reportId}` : null;

  // Rebuild decide-page URL preserving report_id so the user can navigate back.
  const decidePath = reportId
    ? `/execution-sprint/decide?report_id=${reportId}`
    : "/execution-sprint/decide";

  return (
    <div
      className="pt-6 pb-10 flex flex-col sm:flex-row gap-3"
      data-testid="section-secondary-actions"
    >
      <Link href={decidePath}>
        <Button
          variant="ghost"
          className="gap-2 text-muted-foreground hover:text-foreground"
          data-testid="link-return-decision"
        >
          <ArrowLeft className="w-4 h-4" />
          Return to decision page
        </Button>
      </Link>
      {reportRoute && (
        <Link href={reportRoute}>
          <Button
            variant="ghost"
            className="text-muted-foreground hover:text-foreground"
            data-testid="link-review-diagnostic"
          >
            Review my diagnostic again
          </Button>
        </Link>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ExecutionSprintBook() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-[680px] px-6">

        <HeroSection />

        <Section title="What happens next" testId="section-confirmation">
          <p className="text-sm text-foreground/80 leading-relaxed">
            You are securing a focused working session designed to turn your
            diagnostic into a defined first move.
          </p>
          <p className="text-sm text-foreground/80 leading-relaxed mt-3">
            There is no long-term commitment.
            <br />
            This is a single, contained step.
          </p>
        </Section>

        <section className="py-8 border-b border-border/50" data-testid="section-sprint-summary">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground mb-4">
            Execution Sprint
          </h2>
          <SummaryCard />
        </section>

        <section className="py-8 border-b border-border/50" data-testid="section-pricing">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground mb-4">
            Investment
          </h2>
          <PricingBlock />
        </section>

        <Section title="What you need before booking" testId="section-prereqs">
          <ul className="space-y-2 mb-4">
            {[
              "your diagnostic is complete",
              "you are ready to act on the constraint identified",
              "you can commit time to a focused working session",
            ].map((item, i) => (
              <li
                key={i}
                className="flex items-start gap-2.5 text-sm text-foreground/80"
                data-testid={`text-prereq-${i}`}
              >
                <span className="mt-1.5 w-1 h-1 rounded-full bg-muted-foreground shrink-0" />
                {item}
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted-foreground">
            If those are true, you are ready to proceed.
          </p>
        </Section>

        <CTASection />

        <NoteBlock />

        <SecondaryLinks />

      </div>
    </div>
  );
}
