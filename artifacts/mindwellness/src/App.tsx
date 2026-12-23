import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

// Pages
import Home from "@/pages/Home";
import Login from "@/pages/Login";
import Signup from "@/pages/Signup";
import ForgotPassword from "@/pages/ForgotPassword";
import AccountDashboard from "@/pages/Dashboard";
import WellnessPage from "@/pages/WellnessPage";
import BreathePage from "@/pages/BreathePage";
import DietPage from "@/pages/DietPage";
import TodoPage from "@/pages/TodoPage";
import HealingPage from "@/pages/HealingPage";
import DashboardPage from "@/pages/DashboardPage";
import MusicPage from "@/pages/MusicPage";
import ImagesPage from "@/pages/ImagesPage";
import InspirationsPage from "@/pages/InspirationsPage";
import BooksPage from "@/pages/BooksPage";
import ResetPlanPage from "@/pages/ResetPlanPage";
import JourneyPage from "@/pages/JourneyPage"; // ← FIX: was never imported
import ChatPage from "@/pages/ChatPage";
import SniperGamePage from "@/pages/SniperGamePage"; // ← FIX: register the sniper game route import
import CarromArcadePage from "@/pages/CarromArcadePage"; // ← FIX: register the Carrom game route import
import NotFound from "@/pages/not-found";

// Components & Providers
import { Protected } from "@/components/auth/Protected";
import { AuthProvider } from "@/hooks/use-auth";
import { GamificationProvider } from "@/hooks/use-gamification";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />

      {/* Protected Routes */}
      <Route path="/dashboard">{()    => <Protected><DashboardPage /></Protected>}</Route>
      <Route path="/journey">{()      => <Protected><JourneyPage /></Protected>}</Route> {/* ← FIX: route was missing */}
      <Route path="/music">{()        => <Protected><MusicPage /></Protected>}</Route>
      <Route path="/images">{()       => <Protected><ImagesPage /></Protected>}</Route>
      <Route path="/inspirations">{() => <Protected><InspirationsPage /></Protected>}</Route>
      <Route path="/wellness">{()     => <Protected><WellnessPage /></Protected>}</Route>
      <Route path="/healing">{()      => <Protected><HealingPage /></Protected>}</Route>
      <Route path="/breathe">{()      => <Protected><BreathePage /></Protected>}</Route>
      <Route path="/diet">{()         => <Protected><DietPage /></Protected>}</Route>
      <Route path="/todo">{()         => <Protected><TodoPage /></Protected>}</Route>
      <Route path="/books">{()        => <Protected><BooksPage /></Protected>}</Route>
      <Route path="/reset-plan">{()   => <Protected><ResetPlanPage /></Protected>}</Route>
      <Route path="/sniper-game">{()  => <Protected><SniperGamePage /></Protected>}</Route> {/* ← FIX: add sniper game route */}
      <Route path="/carrom-game">{()  => <Protected><CarromArcadePage /></Protected>}</Route> {/* ← FIX: add Carrom game route */}

      {/* Public Routes */}
      <Route path="/chat" component={ChatPage} />
      <Route path="/login" component={Login} />
      <Route path="/signup" component={Signup} />
      <Route path="/forgot-password" component={ForgotPassword} />
      <Route path="/account">{() => <Protected><AccountDashboard /></Protected>}</Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const base = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <GamificationProvider>
          <TooltipProvider>
            <WouterRouter base={base}>
              <Router />
            </WouterRouter>
            <Toaster />
          </TooltipProvider>
        </GamificationProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;