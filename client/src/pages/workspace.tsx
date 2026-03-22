import { useEffect, useState } from "react";
import { useParams, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { FileText, Home, ArrowLeft } from "lucide-react";
import { fetchReportData, type ReportData } from "@/lib/report";
import { buildWorkspaceViewModel, type WorkspaceViewModel } from "@/lib/workspace-view-model";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { ExecutionPriorityBlock } from "@/components/workspace/ExecutionPriorityBlock";
import { ReportSectionsList } from "@/components/workspace/ReportSectionsList";
import { StateAnchorPanel } from "@/components/workspace/StateAnchorPanel";
import { AmbientSupportPanel } from "@/components/workspace/AmbientSupportPanel";
import { ReturnContextBanner } from "@/components/workspace/ReturnContextBanner";
import { RileyResumePanel } from "@/components/workspace/RileyResumePanel";
import { OscarClarifierPanel } from "@/components/workspace/OscarClarifierPanel";
import type { RileyStateRecord } from "@shared/schema";
import type { ReturnContext } from "@/lib/workspace-view-model";

// ─── Data fetching ─────────────────────────────────────────────────────────────

async function fetchRileyState(conversationId: number): Promise<RileyStateRecord | null> {
  try {
    const res = await fetch(`/api/riley/state/${conversationId}`);
    if (res.status === 404) return null;
    if (!res.ok) return null;
    const json = await res.json();
    return json ?? null;
  } catch {
    return null;
  }
}

// ─── Loading skeleton ──────────────────────────────────────────────────────────

function WorkspaceSkeleton() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
    </div>
  );
}

// ─── Error state ───────────────────────────────────────────────────────────────

function WorkspaceError({ id }: { id: number }) {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="text-center">
        <p className="text-muted-foreground mb-4">
          Workspace data could not be loaded for this session.
        </p>
        <div className="flex gap-3 justify-center flex-wrap">
          <Link href={`/report/${id}`}>
            <Button variant="outline" size="sm" className="gap-2" data-testid="button-goto-report">
              <FileText className="w-4 h-4" />
              View Report
            </Button>
          </Link>
          <Link href="/">
            <Button variant="ghost" size="sm" className="gap-2" data-testid="button-goto-home">
              <Home className="w-4 h-4" />
              Return Home
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

// ─── Workspace header ──────────────────────────────────────────────────────────

function WorkspaceHeader({ conversationId }: { conversationId: number }) {
  return (
    <div className="flex items-center justify-between flex-wrap gap-4">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
          <span className="font-display font-bold text-base text-primary">O</span>
        </div>
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground leading-none mb-0.5">
            Oscar Diagnostic
          </p>
          <h1
            className="text-sm font-display font-semibold text-foreground leading-tight"
            data-testid="text-workspace-title"
          >
            Post-Diagnostic Workspace
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Link href={`/report/${conversationId}`}>
          <Button
            variant="outline"
            size="sm"
            className="gap-2 text-xs"
            data-testid="button-header-view-report"
          >
            <FileText className="w-3.5 h-3.5" />
            Full Report
          </Button>
        </Link>
        <Link href="/">
          <Button
            variant="ghost"
            size="sm"
            className="gap-2 text-xs text-muted-foreground"
            data-testid="button-header-home"
          >
            <Home className="w-3.5 h-3.5" />
            Home
          </Button>
        </Link>
      </div>
    </div>
  );
}

// ─── No-EP fallback ────────────────────────────────────────────────────────────

const NO_EP_COPY: Record<string, string> = {
  no_riley_state:
    "The execution priority and pathway will appear here once the session has reached the assessment layer. The governance report is available below.",
  no_ep_legacy:
    "This session was completed before the execution priority layer was available. The governance report below contains the full diagnostic output.",
};

function NoExecutionPriorityNote({
  conversationId,
  returnState,
}: {
  conversationId: number;
  returnState: ReturnContext["type"];
}) {
  const body = NO_EP_COPY[returnState] ?? NO_EP_COPY.no_riley_state;

  return (
    <div
      className="rounded-xl border border-border/60 bg-muted/30 p-6"
      data-testid="block-no-ep"
    >
      <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-2">
        Execution Priority
      </p>
      <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
      <Link href={`/report/${conversationId}`}>
        <a className="inline-block mt-4 text-xs text-primary hover:text-primary/80 font-medium transition-colors">
          View governance report →
        </a>
      </Link>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function PostDiagnosticWorkspacePage() {
  const params = useParams();
  const id = Number(params.id);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [vm, setVm] = useState<WorkspaceViewModel | null>(null);

  useEffect(() => {
    if (!id || isNaN(id)) {
      setError(true);
      setLoading(false);
      return;
    }

    // Fetch report and Riley state in parallel
    Promise.all([
      fetchReportData(id).catch((err) => {
        // If NO_DATA, return null — we'll handle the error state
        if (err?.message === "NO_DATA") return null as ReportData | null;
        return null as ReportData | null;
      }),
      fetchRileyState(id),
    ]).then(([report, rileyState]) => {
      if (!report) {
        setError(true);
      } else {
        setVm(buildWorkspaceViewModel(report, rileyState));
      }
    }).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <WorkspaceSkeleton />;
  if (error || !vm) return <WorkspaceError id={id} />;

  return (
    <WorkspaceShell
      header={<WorkspaceHeader conversationId={id} />}
      main={
        <>
          {/* Return state context — always shown, state-differentiated */}
          <ReturnContextBanner vm={vm.returnContext} />

          {/* EP + Pathway — combined visual container */}
          {vm.executionPriority ? (
            <ExecutionPriorityBlock vm={vm.executionPriority} />
          ) : (
            <NoExecutionPriorityNote
              conversationId={id}
              returnState={vm.returnContext.type}
            />
          )}

          {/* Report sections index */}
          <ReportSectionsList sections={vm.reportSections} conversationId={id} />
        </>
      }
      sidebar={
        <>
          {/* Riley state — shown only when state exists */}
          {vm.stateAnchor && <StateAnchorPanel vm={vm.stateAnchor} />}

          {/* Ambient support — always shown */}
          <AmbientSupportPanel vm={vm.ambientSupport} />

          {/* Scaffolds — return null until built */}
          <RileyResumePanel />
          <OscarClarifierPanel />
        </>
      }
    />
  );
}
