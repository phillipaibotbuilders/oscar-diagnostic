import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { motion } from "framer-motion";

export default function BookGovernanceBriefing() {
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
          Lane 3
        </p>
        <h1 className="text-2xl sm:text-3xl font-display font-semibold text-foreground mb-4 tracking-tight" data-testid="text-page-title">
          Leadership Governance Briefing
        </h1>
        <p className="text-muted-foreground text-base sm:text-lg leading-relaxed mb-10">
          Your diagnostic indicates that a structured leadership briefing is the appropriate next step. This session brings together the findings from your governance report and provides a facilitated discussion for senior decision-makers.
        </p>
        <p className="text-sm text-muted-foreground/60 mb-10">
          Booking details and availability will be confirmed following your request.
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
