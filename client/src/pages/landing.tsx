import { ArrowRight, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";

const OSCAR_URL     = "https://oscar.humanheartbeatai.co.uk";
const SUPPORT_EMAIL = "oscar@humanheartbeatai.co.uk";

// ─── Shared primitives ────────────────────────────────────────────────────────

function OscarMark() {
  return (
    <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10 shrink-0">
      <span className="font-display font-bold text-base text-primary">O</span>
    </div>
  );
}

function Divider() {
  return <div className="w-full h-px bg-border/50" />;
}

// ─── Hero ─────────────────────────────────────────────────────────────────────

function Hero() {
  return (
    <section
      className="pt-16 pb-14 px-6 flex flex-col items-center text-center"
      data-testid="section-hero"
    >
      <OscarMark />

      <p
        className="mt-6 text-xs font-semibold uppercase tracking-widest text-muted-foreground"
        data-testid="text-hero-eyebrow"
      >
        OSCAR Diagnostic
      </p>

      <h1
        className="mt-3 text-3xl sm:text-4xl font-display font-semibold text-foreground tracking-tight leading-tight max-w-sm"
        data-testid="text-hero-headline"
      >
        Clarity before implementation.
      </h1>

      <p
        className="mt-5 text-base text-foreground/75 leading-relaxed max-w-md"
        data-testid="text-hero-primary-copy"
      >
        OSCAR is a structured diagnostic designed to help leaders understand
        how decisions, communication, operations, and AI use are actually being
        shaped inside the business.
      </p>

      <p
        className="mt-4 text-sm text-muted-foreground leading-relaxed max-w-sm"
        data-testid="text-hero-secondary-copy"
      >
        This is not a survey. It is a paid diagnostic experience built to
        create clarity before wider systems, automation, or AI are introduced.
      </p>

      <a
        href={OSCAR_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-8"
        data-testid="link-hero-cta"
      >
        <Button
          size="lg"
          className="gap-2 px-7 rounded-xl shadow-md shadow-primary/15 font-semibold"
          data-testid="button-hero-cta"
        >
          Go to the official OSCAR page
          <ArrowRight className="w-4 h-4" />
        </Button>
      </a>
    </section>
  );
}

// ─── How access works ─────────────────────────────────────────────────────────

interface AccessRowProps {
  label: string;
  description: string;
  action?: { text: string; href: string };
  testId: string;
}

function AccessRow({ label, description, action, testId }: AccessRowProps) {
  return (
    <div
      className="flex flex-col sm:flex-row sm:items-center gap-3 py-5"
      data-testid={testId}
    >
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-foreground">{label}</p>
        <p className="text-sm text-muted-foreground mt-0.5 leading-relaxed">
          {description}
        </p>
      </div>
      {action && (
        <a
          href={action.href}
          target={action.href.startsWith("http") ? "_blank" : undefined}
          rel={action.href.startsWith("http") ? "noopener noreferrer" : undefined}
          className="text-sm font-medium text-primary hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          data-testid={`${testId}-link`}
        >
          {action.text} →
        </a>
      )}
    </div>
  );
}

function AccessSection() {
  return (
    <section
      className="px-6 pb-12"
      data-testid="section-access"
    >
      <div className="max-w-lg mx-auto">
        <h2
          className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2"
          data-testid="text-access-heading"
        >
          How access works
        </h2>
        <p
          className="text-sm text-muted-foreground leading-relaxed mb-4"
          data-testid="text-access-intro"
        >
          OSCAR diagnostic access is issued through secure purchase or
          invitation links.
        </p>

        <div className="rounded-2xl border border-border/60 bg-card divide-y divide-border/40 overflow-hidden">
          <div className="px-5">
            <AccessRow
              label="Learn about OSCAR"
              description="Continue to the official Human Heartbeat AI page."
              action={{ text: "Visit OSCAR", href: OSCAR_URL }}
              testId="row-learn"
            />
          </div>
          <div className="px-5">
            <AccessRow
              label="Purchased access"
              description="Use the secure diagnostic link sent to your email."
              testId="row-purchased"
            />
          </div>
          <div className="px-5">
            <AccessRow
              label="Need support?"
              description={`Contact ${SUPPORT_EMAIL}`}
              action={{ text: "Email support", href: `mailto:${SUPPORT_EMAIL}` }}
              testId="row-support"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Positioning ──────────────────────────────────────────────────────────────

function PositioningSection() {
  return (
    <section
      className="px-6 py-14"
      data-testid="section-positioning"
    >
      <div className="max-w-lg mx-auto text-center">
        <h2
          className="text-2xl sm:text-3xl font-display font-semibold text-foreground tracking-tight leading-snug"
          data-testid="text-positioning-headline"
        >
          AI with a Human Heartbeat.
        </h2>
        <p
          className="mt-5 text-sm text-muted-foreground leading-relaxed max-w-sm mx-auto"
          data-testid="text-positioning-copy"
        >
          OSCAR does not replace human judgement. It helps reveal the
          operational picture so better decisions can be made with clarity,
          context, and control.
        </p>
        <p
          className="mt-5 text-xs font-semibold uppercase tracking-widest text-muted-foreground/60"
          data-testid="text-positioning-support"
        >
          Where AI stops. Humans decide.
        </p>
      </div>
    </section>
  );
}

// ─── Footer ───────────────────────────────────────────────────────────────────

function Footer() {
  return (
    <footer
      className="px-6 py-8 border-t border-border/40"
      data-testid="section-footer"
    >
      <div className="max-w-lg mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
        <div className="flex flex-col gap-0.5">
          <p
            className="text-sm font-semibold text-foreground"
            data-testid="text-footer-brand"
          >
            Human Heartbeat AI
          </p>
          <p
            className="text-xs text-muted-foreground"
            data-testid="text-footer-product"
          >
            OSCAR Diagnostic
          </p>
        </div>
        <a
          href={`mailto:${SUPPORT_EMAIL}`}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          data-testid="link-footer-support"
        >
          <Mail className="w-3.5 h-3.5" />
          {SUPPORT_EMAIL}
        </a>
      </div>
    </footer>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function Landing() {
  return (
    <div
      className="min-h-screen bg-background text-foreground flex flex-col"
      data-testid="page-landing"
    >
      <div className="flex-1 flex flex-col max-w-xl mx-auto w-full">
        <Hero />
        <Divider />
        <AccessSection />
        <Divider />
        <PositioningSection />
      </div>
      <Footer />
    </div>
  );
}
