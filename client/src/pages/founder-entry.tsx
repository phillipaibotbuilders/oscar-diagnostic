import { useState, useEffect } from "react";
import { useLocation, useSearch } from "wouter";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { setActiveSessionId } from "@/lib/session";
import { vortexFetch } from "@/lib/vortex";
import { type Stage0Context, auditStage0Context } from "@shared/stage0";
import { AiPresenceSelector, type AiPresenceLevel } from "@/components/ai-presence-selector";

// ─── Founder Training Entry ────────────────────────────────────────────────────
//
// Internal-only entry point for founder-issued onboarding and training access.
// Not publicly linked. Accessed via a founder-issued URL containing an access
// token: /founder-entry?t=<FOUNDER_ACCESS_TOKEN>
//
// Two-step flow:
//   Step 1 — Server validates token + inputs (/api/internal/founder-start)
//   Step 2 — Client calls Vortex directly with LANDING_ACTIVATION + stage_0_context
//             (Vortex requires LANDING_ACTIVATION to come from a browser origin)
//   Step 3 — Client fires audit log (/api/internal/founder-audit) fire-and-forget
//
// All session flags (entry_mode, payment_status, source) are logged server-side.

export default function FounderEntry() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const params = new URLSearchParams(search);
  const token = params.get("t") || "";

  const [name, setName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [industry, setIndustry] = useState("");
  const [website, setWebsite] = useState("");
  const [diagnosticTrigger, setDiagnosticTrigger] = useState("");
  const [aiAccountabilityOwner, setAiAccountabilityOwner] = useState("");
  const [reportEmail, setReportEmail] = useState("");
  const [clientAiUseSelfAssessment, setClientAiUseSelfAssessment] = useState<AiPresenceLevel | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // If no token is present in the URL, show a neutral inactive state.
  const hasToken = !!token;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const n    = name.trim();
    const b    = businessName.trim();
    const ind  = industry.trim();
    const web  = website.trim() || null;
    const trig = diagnosticTrigger.trim();
    const aao  = aiAccountabilityOwner.trim();
    const re   = reportEmail.trim();

    // ── Client-side completeness guard ──────────────────────────────────────
    // All 7 Stage 0 fields + AI Presence Gate must be supplied. Do NOT submit
    // if any required field is missing — Vortex will reject an incomplete context.
    if (!n || !b || !ind || !trig || !aao || !re || !clientAiUseSelfAssessment) {
      setError("All fields are required. Please complete the form before continuing.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      // ── Step 1: Server validates token + inputs ──────────────────────────────
      const validateRes = await fetch("/api/internal/founder-start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, name: n, businessName: b, industry: ind, website: web }),
      });

      if (!validateRes.ok) {
        const d = await validateRes.json().catch(() => ({}));
        setError(validateRes.status === 403 ? "ACCESS DENIED" : (d.message || "Unable to start diagnostic. Please try again."));
        setIsSubmitting(false);
        return;
      }

      // ── Step 2: Client calls Vortex directly (LANDING_ACTIVATION) ───────────
      // Vortex enforces this origin must come from a browser client, not server.
      const stage0: Stage0Context = {
        participant_name:        n,
        organisation_name:       b,
        industry_description:    ind,
        website_url:             web,
        diagnostic_trigger:      trig,
        ai_accountability_owner: aao,
        report_email:            re,
      };

      auditStage0Context("FOUNDER_ENTRY_CLIENT", stage0);

      // Send ONLY origin + stage_0_context — identical shape to ai-reality-landing.
      // entry_mode / payment_status / source are training-mode flags; they are
      // captured in the server audit log and must NOT be sent to Vortex via the
      // browser gate (LANDING_ACTIVATION rejects requests with training fields).
      let vStatus: number;
      let bodyText: string;
      let vData: any;

      try {
        ({ status: vStatus, bodyText, json: vData } = await vortexFetch(
          "POST",
          "/api/oscar/diagnostic/start",
          {
            origin:            "LANDING_ACTIVATION",
            stage_0_context:   stage0,
            ai_presence_gate:  clientAiUseSelfAssessment,
          }
        ));
      } catch (vortexErr: any) {
        console.error("[FOUNDER_ENTRY] vortexFetch threw:", vortexErr);
        setError(`Session error: ${vortexErr.message}`);
        setIsSubmitting(false);
        return;
      }

      if (vStatus < 200 || vStatus >= 300) {
        const detail = vData?.message || vData?.error || bodyText.slice(0, 200);
        console.error(`[FOUNDER_ENTRY] Vortex ${vStatus}: ${detail}`);
        setError(`Session error (${vStatus}): ${detail}`);
        setIsSubmitting(false);
        return;
      }

      const conversationId = vData?.conversation_id || vData?.conversationId || vData?.id;
      if (!conversationId) {
        console.error("[FOUNDER_ENTRY] No conversationId in Vortex response:", JSON.stringify(vData));
        setError("Session created but no ID returned — contact support.");
        setIsSubmitting(false);
        return;
      }

      // ── Step 3: Navigate immediately ────────────────────────────────────────
      setActiveSessionId(conversationId);
      setLocation(`/chat/${conversationId}`);

      // ── Step 4: Fire-and-forget audit log (does not block navigation) ────────
      fetch("/api/internal/founder-audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          conversationId,
          name: n,
          businessName: b,
          industry: ind,
          website: web,
          diagnosticTrigger: trig,
          aiAccountabilityOwner: aao,
          reportEmail: re,
        }),
      }).catch((err) => console.warn("[FOUNDER_ENTRY] Audit log failed (non-blocking):", err));

    } catch (err: any) {
      console.error("[FOUNDER_ENTRY] Unexpected error:", err);
      setError("Unable to start diagnostic. Please try again.");
      setIsSubmitting(false);
    }
  };

  if (!hasToken) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-background to-secondary/30 flex flex-col items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-sm"
        >
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-primary/10 mb-6">
            <span className="font-display font-bold text-xl text-primary">O</span>
          </div>
          <p
            className="text-base text-foreground/60 leading-relaxed"
            data-testid="text-inactive-state"
          >
            This session link is not currently active.
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/30 flex flex-col items-center justify-center px-4 py-10 sm:p-8">
      <div style={{position:"fixed",top:0,left:0,right:0,zIndex:99999,background:"#00aa44",color:"#fff",fontFamily:"monospace",fontWeight:"bold",fontSize:"13px",textAlign:"center",padding:"4px",letterSpacing:"1px"}} data-testid="founder-route-marker">
        FOUNDER ENTRY ROUTE HIT
      </div>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="max-w-md w-full"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-primary/10 mb-5">
            <span className="font-display font-bold text-xl text-primary">O</span>
          </div>
          <h1
            className="text-3xl sm:text-4xl font-bold font-display text-foreground mb-3 tracking-tight"
            data-testid="text-entry-heading"
          >
            Diagnostic Entry
          </h1>
          <p
            className="text-sm text-foreground/60 leading-relaxed"
            data-testid="text-entry-subheading"
          >
            Your session is being prepared. Please complete the following before
            continuing.
          </p>
        </div>

        {/* Privileged route notice */}
        <div
          className="mb-7 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3"
          data-testid="text-privileged-notice"
        >
          <p className="text-xs text-foreground/70 leading-relaxed">
            This is a privileged diagnostic entry route. All seven pre-diagnostic
            context fields are required before a session can be created. No session
            will be started if any field is incomplete.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Name */}
          <div className="space-y-2">
            <Label
              htmlFor="entry-name"
              className="text-sm font-medium text-foreground/80"
            >
              Your name
            </Label>
            <Input
              id="entry-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="First and last name"
              required
              disabled={isSubmitting}
              autoComplete="name"
              data-testid="input-name"
              className="bg-background"
            />
          </div>

          {/* Business name */}
          <div className="space-y-2">
            <Label
              htmlFor="entry-business"
              className="text-sm font-medium text-foreground/80"
            >
              Business name
            </Label>
            <Input
              id="entry-business"
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Organisation or trading name"
              required
              disabled={isSubmitting}
              autoComplete="organization"
              data-testid="input-business-name"
              className="bg-background"
            />
          </div>

          {/* Industry */}
          <div className="space-y-2">
            <Label
              htmlFor="entry-industry"
              className="text-sm font-medium text-foreground/80"
            >
              Industry
            </Label>
            <Input
              id="entry-industry"
              type="text"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              placeholder="e.g. Construction, Professional services, Retail"
              required
              disabled={isSubmitting}
              data-testid="input-industry"
              className="bg-background"
            />
          </div>

          {/* Website (optional) */}
          <div className="space-y-2">
            <Label
              htmlFor="entry-website"
              className="text-sm font-medium text-foreground/80"
            >
              Website{" "}
              <span className="text-muted-foreground/50 font-normal text-xs">
                (optional)
              </span>
            </Label>
            <Input
              id="entry-website"
              type="url"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://example.com"
              disabled={isSubmitting}
              autoComplete="url"
              data-testid="input-website"
              className="bg-background"
            />
          </div>

          {/* Divider */}
          <div className="pt-1 pb-1 border-t border-border/50" />

          {/* Diagnostic trigger */}
          <div className="space-y-2">
            <Label
              htmlFor="entry-trigger"
              className="text-sm font-medium text-foreground/80"
            >
              What has prompted this diagnostic review?
            </Label>
            <Input
              id="entry-trigger"
              type="text"
              value={diagnosticTrigger}
              onChange={(e) => setDiagnosticTrigger(e.target.value)}
              placeholder="e.g. Board request, strategic planning, AI proposal received"
              required
              disabled={isSubmitting}
              data-testid="input-diagnostic-trigger"
              className="bg-background"
            />
          </div>

          {/* AI accountability owner */}
          <div className="space-y-2">
            <Label
              htmlFor="entry-accountability"
              className="text-sm font-medium text-foreground/80"
            >
              Who is accountable for AI decisions in your organisation?
            </Label>
            <Input
              id="entry-accountability"
              type="text"
              value={aiAccountabilityOwner}
              onChange={(e) => setAiAccountabilityOwner(e.target.value)}
              placeholder="e.g. CEO, Director of Operations, yourself"
              required
              disabled={isSubmitting}
              data-testid="input-ai-accountability-owner"
              className="bg-background"
            />
          </div>

          {/* Report email */}
          <div className="space-y-2">
            <Label
              htmlFor="entry-report-email"
              className="text-sm font-medium text-foreground/80"
            >
              Email address for the diagnostic report
            </Label>
            <Input
              id="entry-report-email"
              type="email"
              value={reportEmail}
              onChange={(e) => setReportEmail(e.target.value)}
              placeholder="you@example.com"
              required
              disabled={isSubmitting}
              autoComplete="email"
              data-testid="input-report-email"
              className="bg-background"
            />
          </div>

          {/* AI Presence Gate */}
          <div className="space-y-2 pt-1" data-testid="block-ai-presence-gate">
            <Label className="text-sm font-medium text-foreground/80">
              Is AI currently being used anywhere in your business?
            </Label>
            <p className="text-xs text-muted-foreground">
              Select one — this gives OSCAR your starting view. The diagnostic will test perception against evidence.
            </p>
            <AiPresenceSelector
              value={clientAiUseSelfAssessment}
              onChange={setClientAiUseSelfAssessment}
              disabled={isSubmitting}
            />
          </div>

          {/* Error */}
          {error && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-sm text-destructive text-center"
              data-testid="text-entry-error"
            >
              {error}
            </motion.p>
          )}

          {/* Submit */}
          <div className="pt-2">
            <Button
              type="submit"
              disabled={
                isSubmitting ||
                !name.trim() ||
                !businessName.trim() ||
                !industry.trim() ||
                !diagnosticTrigger.trim() ||
                !aiAccountabilityOwner.trim() ||
                !reportEmail.trim() ||
                !clientAiUseSelfAssessment
              }
              size="lg"
              className="w-full text-base font-semibold py-5 rounded-xl shadow-lg shadow-primary/20"
              data-testid="button-begin-diagnostic"
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                  Starting diagnostic…
                </span>
              ) : (
                "Begin Diagnostic →"
              )}
            </Button>
          </div>

          <p
            className="text-xs text-muted-foreground/50 text-center"
            data-testid="text-entry-microcopy"
          >
            No action is taken beyond the diagnostic without your decision.
          </p>
        </form>
      </motion.div>
    </div>
  );
}
