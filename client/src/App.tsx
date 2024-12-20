import { useState, useEffect } from "react";
import { Switch, Route } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import Home from "@/pages/Home";
import { useToast } from "@/hooks/use-toast";

// fallback 404 not found page
function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gray-50">
      <Card className="w-full max-w-md mx-4">
        <CardContent className="pt-6">
          <div className="flex mb-4 gap-2">
            <AlertCircle className="h-8 w-8 text-red-500" />
            <h1 className="text-2xl font-bold text-gray-900">404 Page Not Found</h1>
          </div>

          <p className="mt-4 text-sm text-gray-600">
            Did you forget to add the page to the router?
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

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
      {appState === 'loading' && (
        <div style={{ 
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          width: '100vw',
          height: '100vh',
          backgroundColor: '#343541',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999
        }}>
          <div style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            alignItems: 'center', 
            gap: '3rem',
            transform: 'scale(1)' // Force scale
          }}>
            <div style={{
              position: 'relative',
              width: '160px',
              height: '160px',
              transform: 'scale(1.5)',
              transformOrigin: 'center',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <svg 
                width="160" 
                height="160" 
                viewBox="0 0 160 160" 
                style={{
                  animation: 'spin 1s linear infinite',
                  transformOrigin: 'center'
                }}
              >
                <circle
                  cx="80"
                  cy="80"
                  r="70"
                  stroke="rgba(255, 255, 255, 0.2)"
                  strokeWidth="12"
                  fill="none"
                />
                <circle
                  cx="80"
                  cy="80"
                  r="70"
                  stroke="white"
                  strokeWidth="12"
                  fill="none"
                  strokeDasharray="110 330"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <div style={{ 
              color: 'white', 
              fontSize: '1.25rem',
              fontWeight: 500,
              letterSpacing: '0.1em',
              textAlign: 'center',
              marginTop: '1rem'
            }}>
              Initializing...
            </div>
          </div>
        </div>
      )}
      
      {/* Error state */}
      {appState === 'error' && (
        <div style={{ 
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          width: '100vw',
          height: '100vh',
          backgroundColor: '#343541',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999
        }}>
          <Card className="w-full max-w-md mx-4">
            <CardContent className="pt-6">
              <div className="flex mb-4 gap-2">
                <AlertCircle className="h-8 w-8 text-red-500" />
                <h1 className="text-2xl font-bold text-gray-900">Initialization Failed</h1>
              </div>
              <p className="mt-4 text-sm text-gray-600">
                Please try refreshing the page.
              </p>
            </CardContent>
          </Card>
        </div>
      )}
      
      {/* Main app */}
      {appState === 'initialized' && (
        <Switch>
          <Route path="/" component={Home} />
          <Route component={NotFound} />
        </Switch>
      )}
    </>
  );
}

export default App;
