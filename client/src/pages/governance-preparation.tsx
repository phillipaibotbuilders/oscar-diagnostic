import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { motion } from "framer-motion";

export default function GovernancePreparation() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 sm:p-12">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="max-w-xl w-full text-center"
      >
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-primary/8 mb-8">
          <span className="font-display font-bold text-xl text-primary">O</span>
        </div>
        <p className="text-[10px] font-semibold uppercase tracking-widest text-primary/60 mb-4">
          Lane 2
        </p>
        <h1 className="text-2xl sm:text-3xl font-display font-semibold text-foreground mb-4 tracking-tight" data-testid="text-page-title">
          Governance Preparation Programme
        </h1>
        <p className="text-muted-foreground text-base sm:text-lg leading-relaxed mb-10">
          Your diagnostic indicates that governance foundations need to be established before AI deployment can proceed responsibly. This programme prepares your organisation's leadership structures, accountability frameworks, and oversight mechanisms.
        </p>
        <p className="text-sm text-muted-foreground/60 mb-10">
          This programme is delivered in coordination with your diagnostic report. Full details will be provided following onboarding.
        </p>
        <Link href="/">
          <Button variant="outline" className="gap-2" data-testid="button-return-home">
            <ArrowLeft className="w-4 h-4" />
            Return Home
          </Button>
        </Link>
      </motion.div>
    </div>
  );
}
