import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Landing from "@/pages/landing";
import Welcome from "@/pages/welcome";
import Chat from "@/pages/chat";
import Analysis from "@/pages/analysis";
import Reveal from "@/pages/reveal";
import Report from "@/pages/report";
import Summary from "@/pages/summary";
import AIRealityLanding from "@/pages/ai-reality-landing";
import ImplementationBlueprint from "@/pages/implementation-blueprint";
import GovernancePreparation from "@/pages/governance-preparation";
import BookGovernanceBriefing from "@/pages/book-governance-briefing";
import AdminSession from "@/pages/admin-session";
import PostDiagnosticWorkspace from "@/pages/workspace";
import ExecutionProgress from "@/pages/ExecutionProgress";
import SystemDemo from "@/pages/system-demo";
import OscarStart from "@/pages/oscar-start";
import ExecutionSprintBook from "@/pages/execution-sprint-book";
import ExecutionSprintDecide from "@/pages/execution-sprint-decide";
import FounderEntry from "@/pages/founder-entry";
import AdminTrainingSessions from "@/pages/admin-training-sessions";
import AdminTokenSettings from "@/pages/admin-token-settings";
import OscarClaim from "@/pages/oscar-claim";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/welcome" component={Welcome} />
      <Route path="/chat/:id" component={Chat} />
      <Route path="/analysis/:id" component={Analysis} />
      <Route path="/reveal/:id" component={Reveal} />
      <Route path="/report/:id" component={Report} />
      <Route path="/summary/:id" component={Summary} />
      <Route path="/landing/ai-reality-leadership-diagnostic" component={AIRealityLanding} />
      <Route path="/implementation-blueprint" component={ImplementationBlueprint} />
      <Route path="/governance-preparation" component={GovernancePreparation} />
      <Route path="/book-governance-briefing" component={BookGovernanceBriefing} />
      <Route path="/workspace/:id" component={PostDiagnosticWorkspace} />
      <Route path="/admin/session/:conversationId" component={AdminSession} />
      <Route path="/progress" component={ExecutionProgress} />
      <Route path="/system-demo" component={SystemDemo} />
      <Route path="/oscar/start" component={OscarStart} />
      <Route path="/oscar/claim" component={OscarClaim} />
      <Route path="/execution-sprint/decide" component={ExecutionSprintDecide} />
      <Route path="/execution-sprint/book" component={ExecutionSprintBook} />
      <Route path="/founder-entry" component={FounderEntry} />
      <Route path="/admin/training-sessions" component={AdminTrainingSessions} />
      <Route path="/admin/token-settings" component={AdminTokenSettings} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
