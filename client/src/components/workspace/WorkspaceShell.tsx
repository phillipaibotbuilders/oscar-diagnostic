import { motion } from "framer-motion";

interface WorkspaceShellProps {
  header: React.ReactNode;
  main: React.ReactNode;
  sidebar: React.ReactNode;
}

export function WorkspaceShell({ header, main, sidebar }: WorkspaceShellProps) {
  return (
    <div className="min-h-screen bg-background">
      {/* Header band */}
      <div className="border-b border-border/60 bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4">
          {header}
        </div>
      </div>

      {/* Two-column body */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_308px] gap-8 items-start">
          {/* Main column (70%) */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="min-w-0 space-y-6"
          >
            {main}
          </motion.div>

          {/* Sidebar (30%) — stacks below on mobile */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1, ease: "easeOut" }}
            className="space-y-4 lg:sticky lg:top-[73px]"
          >
            {sidebar}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
