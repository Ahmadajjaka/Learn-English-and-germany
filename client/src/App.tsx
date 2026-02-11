import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Quiz from "@/pages/quiz";

function Router() {
  return (
    <Switch>
      {/* Quiz Page for Telegram Web App */}
      <Route path="/quiz" component={Quiz} />
      
      {/* Default route to Not Found for now since we don't have a main landing page yet (or we can add one later) */}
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
