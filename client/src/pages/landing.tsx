import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowRight, BrainCircuit } from "lucide-react";
import { motion } from "framer-motion";

export default function Landing() {
  const [, setLocation] = useLocation();

  const handleView = () => {
    setLocation("/landing/ai-reality-leadership-diagnostic");
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/30 flex flex-col items-center justify-center p-4 sm:p-8">
      <div className="max-w-3xl w-full">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="glass-panel rounded-3xl p-8 sm:p-16 text-center shadow-2xl shadow-primary/5 border border-primary/10 relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
          <div className="absolute -top-24 -right-24 w-64 h-64 bg-primary/5 rounded-full blur-3xl" />
          <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-primary/5 rounded-full blur-3xl" />

          <div className="relative z-10 flex flex-col items-center">
            <div className="bg-primary/5 p-4 rounded-2xl mb-8 shadow-inner">
              <BrainCircuit className="w-12 h-12 text-primary" strokeWidth={1.5} />
            </div>

            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-foreground mb-6 tracking-tight">
              Oscar
              <span className="block text-xl sm:text-2xl font-light text-muted-foreground mt-2 font-body tracking-normal">
                (Open Diagnostic)
              </span>
            </h1>

            <p className="text-lg sm:text-xl text-muted-foreground mb-10 max-w-xl mx-auto leading-relaxed">
              A structured leadership diagnostic designed to assess your organisation's AI reality.
            </p>

            <p className="text-sm text-muted-foreground/60 mb-6">
              This is a structured diagnostic. Set aside 15–30 minutes.
            </p>

            <Button
              onClick={handleView}
              size="lg"
              className="group text-lg px-8 py-6 rounded-xl shadow-lg shadow-primary/20"
              data-testid="button-start-diagnostic"
            >
              <span className="flex items-center gap-2">
                Start Diagnostic
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </span>
            </Button>

            <p className="text-xs text-muted-foreground/40 mt-4">
              £397 diagnostic — full visibility into how decisions are actually being shaped
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
