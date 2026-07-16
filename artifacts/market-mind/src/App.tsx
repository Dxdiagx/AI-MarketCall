import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ThemeProvider } from "@/components/theme-provider";
import NotFound from '@/pages/not-found';
import { Layout } from "@/components/layout";

// Pages
import Dashboard from "@/pages/dashboard";
import SearchPage from "@/pages/search";
import AnalyzeNew from "@/pages/analyze";
import AnalysesList from "@/pages/analyses";
import AnalysisDetail from "@/pages/analysis-detail";
import Compare from "@/pages/compare";
import ComparisonDetail from "@/pages/comparison-detail";
import ProductsList from "@/pages/products";
import ProductDetail from "@/pages/product-detail";

const queryClient = new QueryClient();

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/search" component={SearchPage} />
        <Route path="/analyze" component={AnalyzeNew} />
        <Route path="/analyses" component={AnalysesList} />
        <Route path="/analyses/:id" component={AnalysisDetail} />
        <Route path="/compare" component={Compare} />
        <Route path="/comparisons/:id" component={ComparisonDetail} />
        <Route path="/products" component={ProductsList} />
        <Route path="/products/:id" component={ProductDetail} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="marketmind-theme">
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
