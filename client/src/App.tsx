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
