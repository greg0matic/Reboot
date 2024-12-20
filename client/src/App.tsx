import { useState, useEffect } from "react";
import { Switch, Route } from "wouter";
import { Card } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import Home from "@/pages/Home";
import { useToast } from "@/hooks/use-toast";

// Layout wrapper to ensure consistent background and sizing
// Base layout component for consistent styling
const Layout = ({ children }: { children: React.ReactNode }) => (
  <div style={{ 
    position: 'fixed',
    inset: 0,
    backgroundColor: '#343541',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 1,
    zIndex: 9999
  }}>
    {children}
  </div>
);

const LoadingSpinner = () => (
  <div style={{ 
    width: '120px',
    height: '120px',
    position: 'relative',
    transform: 'scale(1)'
  }}>
    <div style={{
      position: 'absolute',
      width: '120px',
      height: '120px',
      borderRadius: '50%',
      border: '8px solid rgba(255, 255, 255, 0.2)'
    }} />
    <div style={{
      position: 'absolute',
      width: '120px',
      height: '120px',
      borderRadius: '50%',
      border: '8px solid transparent',
      borderTopColor: 'white',
      animation: 'spinner 1s cubic-bezier(0.55, 0.15, 0.45, 0.85) infinite'
    }} />
  </div>
);

const InitializationLoader = () => (
  <Layout>
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      alignItems: 'center', 
      gap: '2rem' 
    }}>
      <LoadingSpinner />
      <div style={{ 
        color: 'white', 
        fontSize: '1.125rem', 
        fontWeight: 500, 
        letterSpacing: '0.05em' 
      }}>
        Initializing...
      </div>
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
