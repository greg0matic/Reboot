import { useState, useEffect } from "react";
import { Switch, Route } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import Home from "@/pages/Home";
import { useToast } from "@/hooks/use-toast";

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

function LoadingSpinner() {
  return (
    <div className="fixed inset-0 w-screen h-screen bg-[#343541] flex items-center justify-center z-[9999]">
      <div className="flex flex-col items-center gap-12 scale-100">
        <div className="relative w-[160px] h-[160px]">
          <svg
            className="w-[160px] h-[160px] animate-spin"
            viewBox="0 0 160 160"
            xmlns="http://www.w3.org/2000/svg"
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
        <div className="text-white text-xl font-medium tracking-wider text-center">
          Initializing...
        </div>
      </div>
    </div>
  );
}

function App() {
  const [appState, setAppState] = useState<'loading' | 'initialized' | 'error'>('loading');
  const { toast } = useToast();

  useEffect(() => {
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

    initialize();

    return () => {
      isMounted = false;
    };
  }, [toast]);

  if (appState === 'loading') {
    return <LoadingSpinner />;
  }

  if (appState === 'error') {
    return (
      <div className="fixed inset-0 w-screen h-screen bg-[#343541] flex items-center justify-center z-[9999]">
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
    );
  }

  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route component={NotFound} />
    </Switch>
  );
}

export default App;
