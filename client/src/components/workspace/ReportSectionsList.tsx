import { Link } from "wouter";
import { ExternalLink, FileText } from "lucide-react";
import type { ReportSectionVM } from "@/lib/workspace-view-model";

interface Props {
  sections: ReportSectionVM[];
  conversationId: number;
}

export function ReportSectionsList({ sections, conversationId }: Props) {
  return (
    <div
      className="rounded-xl border border-border/60 bg-card shadow-sm overflow-hidden"
      data-testid="block-report-sections"
    >
      <div className="px-6 pt-5 pb-3 border-b border-border/40">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-primary/8 flex items-center justify-center flex-shrink-0">
            <FileText className="w-3.5 h-3.5 text-primary" />
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              Governance Report
            </p>
            <p className="text-sm font-medium text-foreground leading-tight">Report Sections</p>
          </div>
        </div>
      </div>

      <div className="divide-y divide-border/40">
        {sections.map((section, i) => (
          <Link key={section.id} href={`/report/${conversationId}`}>
            <a
              className="flex items-center justify-between gap-3 px-6 py-3.5 hover:bg-muted/50 transition-colors group cursor-pointer"
              data-testid={`link-report-section-${section.id}`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-[11px] font-semibold text-muted-foreground/50 tabular-nums w-4 flex-shrink-0">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span
                  className={`text-sm leading-snug ${
                    section.hasContent
                      ? "text-foreground group-hover:text-primary"
                      : "text-muted-foreground/60"
                  } transition-colors`}
                >
                  {section.title}
                </span>
              </div>
              <ExternalLink
                className="w-3.5 h-3.5 text-muted-foreground/30 group-hover:text-primary/60 flex-shrink-0 transition-colors"
              />
            </a>
          </Link>
        ))}
      </div>

      <div className="px-6 py-3.5 border-t border-border/40 bg-muted/30">
        <Link href={`/report/${conversationId}`}>
          <a
            className="text-xs text-primary hover:text-primary/80 font-medium transition-colors"
            data-testid="link-open-full-report"
          >
            Open full report →
          </a>
        </Link>
      </div>
    </div>
  );
}
