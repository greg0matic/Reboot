import { useState, useEffect } from "react";
import { Switch, Route } from "wouter";
import Home from "@/pages/Home";
import { useToast } from "@/hooks/use-toast";

function InitializationLoader() {
  return (
    <div className="h-screen w-full bg-[#343541] flex items-center justify-center">
      <div className="animate-pulse text-white">Loading...</div>
    </div>
  );
}

function InitializationError() {
  return (
    <div className="h-screen w-full bg-[#343541] flex items-center justify-center">
      <div className="text-white">Failed to initialize. Please refresh the page.</div>
    </div>
  );
}

function App() {
  const [appState, setAppState] = useState<'loading' | 'initialized' | 'error'>('loading');
  const { toast } = useToast();

  useEffect(() => {
    let mounted = true;
    let initializeTimeout: NodeJS.Timeout;
    let retryCount = 0;
    const MAX_RETRIES = 3;

    const initializeApp = async () => {
      try {
        console.log('Starting app initialization...');
        const response = await fetch('/api/session/status');
        
        if (!response.ok) {
          throw new Error(`Session status check failed: ${response.status}`);
        }

        const data = await response.json();
        console.log('Session status:', data);

        if (!data.active || !data.hasContext) {
          console.log('Initializing new session...');
          const resetResponse = await fetch('/api/reset', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
          });

          if (!resetResponse.ok) {
            throw new Error('Failed to initialize session');
          }

          // Verify initialization
          const verifyResponse = await fetch('/api/session/status');
          const verifyData = await verifyResponse.json();
          
          if (!verifyData.active || !verifyData.hasContext) {
            throw new Error('Session initialization verification failed');
          }
        }

        if (mounted) {
          console.log('App initialization successful');
          setAppState('initialized');
        }
      } catch (error) {
        console.error('App initialization error:', error);
        
        if (retryCount < MAX_RETRIES) {
          retryCount++;
          console.log(`Retrying initialization (${retryCount}/${MAX_RETRIES})...`);
          initializeTimeout = setTimeout(initializeApp, 1000);
        } else if (mounted) {
          setAppState('error');
          toast({
            title: 'Initialization Error',
            description: 'Failed to initialize application. Please refresh the page.',
            variant: 'destructive'
          });
        }
      }
    };

    initializeApp();

    return () => {
      mounted = false;
      if (initializeTimeout) {
        clearTimeout(initializeTimeout);
      }
    };
  }, [toast]);

  switch (appState) {
    case 'loading':
      return <InitializationLoader />;
    case 'error':
      return <InitializationError />;
    case 'initialized':
      return (
        <Switch>
          <Route path="/" component={Home} />
        </Switch>
      );
  }
}

export default App;
