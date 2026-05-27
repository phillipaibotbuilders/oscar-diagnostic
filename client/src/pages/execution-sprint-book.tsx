import { Link, useSearch } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ArrowRight, CheckSquare } from "lucide-react";
import type { ExecutionFocus } from "@/lib/cta-router";

// ─── External booking URLs ─────────────────────────────────────────────────────
// Replace these when Square / Calendly links are confirmed.
const BOOKING_URL = "https://REPLACE_WITH_SQUARE_OR_CALENDLY";
const REVIEW_SESSION_URL = "https://REPLACE_WITH_REVIEW_SESSION_LINK";

// ─── Focus content maps ────────────────────────────────────────────────────────
// User-facing translation of canonical CAPTURE / CONTROL / SENSE values.
// Do NOT expose canonical system names directly in the UI.

const FOCUS_BODY: Record<ExecutionFocus, string> = {
  CAPTURE:
    "This Sprint will focus on making inbound work consistently visible and trackable.\n\nThe goal is to ensure enquiries are no longer lost, missed, or dependent on memory, creating a clear and reliable view of what is coming into the business.",
  CONTROL:
    "This Sprint will focus on bringing control to how active work moves through your business.\n\nThe goal is to ensure every job is visible, structured, and accounted for from start to completion.",
  SENSE:
    "This Sprint will focus on making patterns within your operations clearly visible.\n\nThe goal is to surface bottlenecks, repetition, and flow issues so you can clearly understand what is actually happening.",
};

const CHANGE_BODY: Record<ExecutionFocus, string> = {
  CAPTURE:
    "Work that previously lived in conversations, memory, or missed interactions becomes visible and trackable.\n\nYou move from uncertainty about what is coming in, to a clear and reliable flow of enquiries.",
  CONTROL:
    "Work that was previously scattered or unclear becomes structured and deliberately managed.\n\nYou move from reactive handling to a controlled, visible flow of active jobs.",
  SENSE:
    "Patterns that were previously hidden or debated become visible and undeniable.\n\nYou move from uncertainty about what is happening to clear operational understanding.",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function isValidFocus(v: string | null): v is ExecutionFocus {
  return v === "CAPTURE" || v === "CONTROL" || v === "SENSE";
}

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

// FocusBlock — renders only when focus is a valid canonical value.
// Shows approved user-facing copy only. Canonical names never appear in UI.
function FocusBlock({ focus }: { focus: ExecutionFocus }) {
  return (
    <section
      className="py-8 border-b border-border/50"
      data-testid="section-focus-block"
    >
      <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground mb-4">
        Your Sprint Focus
      </h2>
      <p
        className="text-sm text-foreground/80 leading-relaxed whitespace-pre-line"
        data-testid="text-focus-body"
      >
        {FOCUS_BODY[focus]}
      </p>
    </section>
  );
}

// ChangeBlock — renders only when focus is a valid canonical value.
// Placed immediately below FocusBlock.
function ChangeBlock({ focus }: { focus: ExecutionFocus }) {
  return (
    <section
      className="py-8 border-b border-border/50"
      data-testid="section-change-block"
    >
      <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground mb-4">
        What this changes
      </h2>
      <p
        className="text-sm text-foreground/80 leading-relaxed whitespace-pre-line"
        data-testid="text-change-body"
      >
        {CHANGE_BODY[focus]}
      </p>
    </section>
  );
}

// PRICING NOTE: These values are hardcoded fallbacks.
// Live pricing should be supplied by Vortex Runtime or a runtime-controlled config.
// Do not change these values without explicit Founder instruction and canonical price confirmation.
// PricingBlock — shows a specific price when one is provided via URL param,
// or the range fallback when absent.
function PricingBlock({ price }: { price: string | null }) {
  if (price) {
    return (
      <div className="py-2" data-testid="block-pricing">
        <p
          className="text-2xl font-display font-semibold text-foreground tracking-tight mb-1.5"
          data-testid="text-pricing-specific"
        >
          Execution Sprint — £{price}
        </p>
        <p
          className="text-sm text-muted-foreground"
          data-testid="text-pricing-matched"
        >
          Matched to your diagnostic
        </p>
      </div>
    );
  }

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

// ReviewSessionBlock — secondary option, visually subdued.
// Placed after NoteBlock and before SecondaryLinks.
// Must not compete with the primary Sprint CTA.
function ReviewSessionBlock() {
  function handleReview() {
    window.open(REVIEW_SESSION_URL, "_blank", "noopener,noreferrer");
  }

  return (
    <div
      className="py-6 border-b border-border/50"
      data-testid="block-review-session"
    >
      <p
        className="text-xs font-semibold uppercase tracking-widest text-muted-foreground/60 mb-3"
        data-testid="text-review-heading"
      >
        Not ready to proceed yet?
      </p>
      <p className="text-sm text-muted-foreground leading-relaxed mb-1">
        If you want to sense-check the diagnostic before moving forward, you can
        book a short review session.
      </p>
      <p
        className="text-xs text-muted-foreground/60 mb-4"
        data-testid="text-review-detail"
      >
        20-minute OSCAR Review — £127
      </p>
      <Button
        variant="ghost"
        size="sm"
        className="gap-2 text-muted-foreground hover:text-foreground px-0"
        onClick={handleReview}
        data-testid="button-book-review"
      >
        Book a 20-minute review
        <ArrowRight className="w-3.5 h-3.5" />
      </Button>
    </div>
  );
}

function SecondaryLinks({
  reportId,
  focus,
  price,
}: {
  reportId: string | null;
  focus: string | null;
  price: string | null;
}) {
  // Construct the correct report route when report_id was carried forward.
  const reportRoute = reportId ? `/report/${reportId}` : null;

  // Rebuild decide-page URL preserving all known params.
  const decideParams = new URLSearchParams();
  if (reportId) decideParams.set("report_id", reportId);
  if (focus) decideParams.set("focus", focus);
  if (price) decideParams.set("price", price);
  const decideQuery = decideParams.toString();
  const decidePath = `/execution-sprint/decide${decideQuery ? `?${decideQuery}` : ""}`;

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
  const search = useSearch();
  const params = new URLSearchParams(search);
  const reportId = params.get("report_id");
  const focusRaw = params.get("focus");
  const price = params.get("price");

  // Validate focus before rendering focus-conditional blocks.
  const focus: ExecutionFocus | null = isValidFocus(focusRaw) ? focusRaw : null;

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

        {/* Focus and Change blocks — rendered only when focus is a valid canonical value */}
        {focus && <FocusBlock focus={focus} />}
        {focus && <ChangeBlock focus={focus} />}

        <section className="py-8 border-b border-border/50" data-testid="section-pricing">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground mb-4">
            Investment
          </h2>
          <PricingBlock price={price} />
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

        <ReviewSessionBlock />

        <SecondaryLinks reportId={reportId} focus={focusRaw} price={price} />

      </div>
    </div>
  );
}
