import { useEffect, useState } from "react";
import { useParams, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";

const ANALYSIS_STEPS = [
  "Analysing governance signals detected during the conversation…",
  "Mapping responses across governance domains…",
  "Evaluating leadership accountability and operational controls…",
  "Identifying behavioural patterns and data exposure risk…",
  "Preparing your OSCAR Governance report…",
];

const STEP_DURATION = 4400;

export default function Analysis() {
  const params = useParams();
  const id = Number(params.id);
  const [, setLocation] = useLocation();
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    if (currentStep < ANALYSIS_STEPS.length - 1) {
      const timer = setTimeout(() => setCurrentStep((s) => s + 1), STEP_DURATION);
      return () => clearTimeout(timer);
    }

    const finalTimer = setTimeout(() => {
      setLocation(`/report/${id}`);
    }, STEP_DURATION);
    return () => clearTimeout(finalTimer);
  }, [currentStep, id, setLocation]);

  const progress = ((currentStep + 1) / ANALYSIS_STEPS.length) * 100;

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 sm:p-8">
      <div className="max-w-lg w-full text-center">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-16"
        >
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary/8 mb-6">
            <span className="font-display font-bold text-2xl text-primary">O</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-semibold text-foreground mb-2" data-testid="text-analysis-title">
            Analysing your diagnostic
          </h1>
          <p className="text-sm text-muted-foreground">
            Please wait while Oscar processes your responses.
          </p>
        </motion.div>

        <div className="h-20 flex items-center justify-center mb-12">
          <AnimatePresence mode="wait">
            <motion.p
              key={currentStep}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.5, ease: "easeInOut" }}
              className="text-base sm:text-lg text-foreground/80 font-display leading-relaxed"
              data-testid={`text-analysis-step-${currentStep}`}
            >
              {ANALYSIS_STEPS[currentStep]}
            </motion.p>
          </AnimatePresence>
        </div>

        <div className="max-w-xs mx-auto">
          <div className="h-1 bg-secondary rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-primary/60 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.6, ease: "easeOut" }}
            />
          </div>
          <p className="text-[10px] text-muted-foreground/40 mt-3 uppercase tracking-widest font-medium">
            Step {currentStep + 1} of {ANALYSIS_STEPS.length}
          </p>
        </div>
      </div>
    </div>
  );
}
