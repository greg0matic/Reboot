import { useState, useEffect } from "react";
import { Switch, Route } from "wouter";
import { Card } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import Home from "@/pages/Home";
import { useToast } from "@/hooks/use-toast";

// Layout wrapper to ensure consistent background and sizing
// Base layout component for consistent styling
const Layout = ({ children }: { children: React.ReactNode }) => (
  <div className="loading-overlay fixed inset-0 bg-[#343541] flex items-center justify-center">
    {children}
  </div>
);

const LoadingSpinner = () => (
  <div className="w-32 h-32 relative">
    <div className="w-full h-full rounded-full absolute border-8 border-solid border-white/20"></div>
    <div className="w-full h-full rounded-full absolute border-8 border-solid border-white border-t-transparent animate-spin"></div>
  </div>
);

const InitializationLoader = () => (
  <Layout>
    <div className="flex flex-col items-center gap-6 scale-150">
      <LoadingSpinner />
      <div className="text-white text-base font-medium tracking-wide">Initializing...</div>
    </div>
  </Layout>
);

const InitializationError = () => (
  <Layout>
    <Card className="w-full max-w-md mx-4 border-none shadow-lg">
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

function App() {
  const [appState, setAppState] = useState<'loading' | 'initialized' | 'error'>('loading');
  const { toast } = useToast();

  useEffect(() => {
    document.body.classList.add('initializing');
    
    let isMounted = true;
    let retryCount = 0;
    const MAX_RETRIES = 3;
    const RETRY_DELAY = 1000;
    const MIN_LOADING_TIME = 2000;

    const initialize = async () => {
      if (!isMounted) return;

      try {
        const sessionResponse = await fetch('/api/session/status');
        if (!sessionResponse.ok) throw new Error('Session check failed');

        const sessionData = await sessionResponse.json();
        if (!sessionData.active || !sessionData.hasContext) {
          const resetResponse = await fetch('/api/reset', { method: 'POST' });
          if (!resetResponse.ok) throw new Error('Reset failed');
        }

        await new Promise(resolve => setTimeout(resolve, MIN_LOADING_TIME));

        if (isMounted) {
          setAppState('initialized');
          
          requestAnimationFrame(() => {
            if (isMounted) {
              document.body.classList.remove('initializing');
            }
          });
        }
      } catch (error) {
        console.error('Initialization error:', error);
        
        if (retryCount < MAX_RETRIES && isMounted) {
          retryCount++;
          setTimeout(initialize, RETRY_DELAY);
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

    // Start initialization immediately
    initialize();

    // Cleanup function
    return () => {
      isMounted = false;
      document.body.classList.remove('initializing');
    };
  }, [toast]);

  return (
    <>
      {/* Loading overlay */}
      {appState === 'loading' && <InitializationLoader />}
      
      {/* Error state */}
      {appState === 'error' && <InitializationError />}
      
      {/* Main app */}
      {appState === 'initialized' && (
        <Switch>
          <Route path="/" component={Home} />
        </Switch>
      )}
    </>
  );
}

export default App;
