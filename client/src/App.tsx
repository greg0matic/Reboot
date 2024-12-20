import { useState, useEffect } from "react";
import { Switch, Route } from "wouter";
import Home from "@/pages/Home";
import { useToast } from "@/hooks/use-toast";

function App() {
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  // Global app initialization
  useEffect(() => {
    const initializeApp = async () => {
      try {
        // Check session status
        const response = await fetch('/api/session/status');
        if (!response.ok) {
          throw new Error('Failed to check session status');
        }

        const data = await response.json();
        if (!data.active || !data.hasContext) {
          // Initialize new session
          const resetResponse = await fetch('/api/reset', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
          });

          if (!resetResponse.ok) {
            throw new Error('Failed to initialize session');
          }
        }

        setIsInitialized(true);
      } catch (error) {
        console.error('App initialization error:', error);
        toast({
          title: 'Initialization Error',
          description: 'Failed to initialize application. Please refresh the page.',
          variant: 'destructive'
        });
      } finally {
        setIsLoading(false);
      }
    };

    initializeApp();
  }, [toast]);

  if (isLoading) {
    return (
      <div className="h-screen w-full bg-[#343541] flex items-center justify-center">
        <div className="animate-pulse text-white">Loading...</div>
      </div>
    );
  }

  return (
    <Switch>
      {isInitialized ? (
        <Route path="/" component={Home} />
      ) : (
        <div className="h-screen w-full bg-[#343541] flex items-center justify-center">
          <div className="text-white">Failed to initialize. Please refresh the page.</div>
        </div>
      )}
    </Switch>
  );
}

export default App;
