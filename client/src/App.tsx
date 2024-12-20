import { useState, useEffect } from "react";
import { Switch, Route } from "wouter";
import { Card } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import Home from "@/pages/Home";
import { useToast } from "@/hooks/use-toast";

// Layout wrapper to ensure consistent background and sizing
// Base layout component for consistent styling
const Layout = ({ children }: { children: React.ReactNode }) => (
  <div className="loading-overlay fixed inset-0 bg-[#343541] flex items-center justify-center" style={{ zIndex: 9999 }}>
    {children}
  </div>
);

// Loading spinner component with improved animation
const LoadingSpinner = () => (
  <div className="relative">
    <div className="animate-spin rounded-full h-16 w-16 border-4 border-white/20 border-t-white" />
  </div>
);

const InitializationLoader = () => (
  <Layout>
    <div className="flex flex-col items-center gap-4">
      <LoadingSpinner />
      <div className="text-white text-sm font-medium">Initializing...</div>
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
    // Add initializing class to body
    document.body.classList.add('initializing');
    
    let isMounted = true;
    let initializeTimeout: NodeJS.Timeout | null = null;
    let retryCount = 0;
    const MAX_RETRIES = 3;
    const RETRY_DELAY = 1000;

    const initialize = async () => {
      if (!isMounted) return;

      try {
        // First session check
        const response = await fetch('/api/session/status');
        if (!response.ok) throw new Error('Failed to check session status');

        const data = await response.json();
        if (!data.active || !data.hasContext) {
          // Reset session if needed
          const resetResponse = await fetch('/api/reset', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
          });

          if (!resetResponse.ok) throw new Error('Failed to initialize session');

          // Verify reset was successful
          const verifyResponse = await fetch('/api/session/status');
          const verifyData = await verifyResponse.json();
          if (!verifyData.active || !verifyData.hasContext) {
            throw new Error('Session initialization verification failed');
          }
        }

        // Ensure loading state is visible for at least 1 second
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        if (isMounted) {
          // Set app state first
          setAppState('initialized');
          
          // Brief delay before removing initializing class for smooth transition
          setTimeout(() => {
            if (isMounted) {
              document.body.classList.remove('initializing');
            }
          }, 100);
        }
      } catch (error) {
        console.error('Initialization error:', error);
        
        if (retryCount < MAX_RETRIES && isMounted) {
          retryCount++;
          console.log(`Retrying initialization (${retryCount}/${MAX_RETRIES})...`);
          initializeTimeout = setTimeout(initialize, RETRY_DELAY);
        } else if (isMounted) {
          setAppState('error');
          document.body.style.overflow = '';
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
      if (initializeTimeout) {
        clearTimeout(initializeTimeout);
      }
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
