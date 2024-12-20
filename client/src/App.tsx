import { useState, useEffect } from "react";
import { Switch, Route } from "wouter";
import { Card } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import Home from "@/pages/Home";
import { useToast } from "@/hooks/use-toast";

// Layout wrapper to ensure consistent background and sizing
function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen w-full bg-[#343541] flex items-center justify-center">
      {children}
    </div>
  );
}

function InitializationLoader() {
  return (
    <Layout>
      <div className="w-16 h-16 border-4 border-t-transparent border-white rounded-full animate-spin" />
    </Layout>
  );
}

function InitializationError() {
  return (
    <Layout>
      <Card className="w-full max-w-md mx-4">
        <div className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <AlertCircle className="w-6 h-6 text-destructive" />
            <h2 className="text-lg font-semibold">Initialization Failed</h2>
          </div>
          <p className="text-sm text-muted-foreground">
            The application failed to initialize. Please try refreshing the page.
          </p>
        </div>
      </Card>
    </Layout>
  );
}

function App() {
  const [appState, setAppState] = useState<'loading' | 'initialized' | 'error'>('loading');
  const { toast } = useToast();

  useEffect(() => {
    let isMounted = true;
    let initializeTimeout: NodeJS.Timeout | null = null;
    let retryCount = 0;
    const MAX_RETRIES = 3;
    const RETRY_DELAY = 1000;

    const initialize = async () => {
      if (!isMounted) return;

      try {
        const response = await fetch('/api/session/status');
        if (!response.ok) throw new Error('Failed to check session status');

        const data = await response.json();
        if (!data.active || !data.hasContext) {
          const resetResponse = await fetch('/api/reset', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
          });

          if (!resetResponse.ok) throw new Error('Failed to initialize session');
        }

        if (isMounted) setAppState('initialized');
      } catch (error) {
        console.error('Initialization error:', error);
        
        if (retryCount < MAX_RETRIES && isMounted) {
          retryCount++;
          initializeTimeout = setTimeout(initialize, RETRY_DELAY);
        } else if (isMounted) {
          setAppState('error');
          toast({
            title: 'Error',
            description: 'Failed to initialize application',
            variant: 'destructive',
          });
        }
      }
    };

    // Start initialization
    initialize();

    // Cleanup function
    return () => {
      isMounted = false;
      if (initializeTimeout) clearTimeout(initializeTimeout);
    };
  }, [toast]); // Only depend on toast to prevent unnecessary re-runs

  // Render the appropriate view based on app state
  if (appState === 'loading') return <InitializationLoader />;
  if (appState === 'error') return <InitializationError />;
  
  return (
    <Switch>
      <Route path="/" component={Home} />
    </Switch>
  );
}

export default App;
