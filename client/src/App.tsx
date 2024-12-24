import { useState, useEffect } from "react";
import { Switch, Route } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import Home from "@/pages/Home";
import { useToast } from "@/hooks/use-toast";
import { LoadingSpinner } from "@/components/LoadingSpinner";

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
  const [screenshotMode, setScreenshotMode] = useState(false);
  const { toast } = useToast();

  // Handle screenshot mode toggle based on URL parameter
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const isScreenshotMode = urlParams.get('screenshot') === 'true';
    setScreenshotMode(isScreenshotMode);

    if (isScreenshotMode) {
      console.log('Screenshot mode enabled');
      document.documentElement.classList.add('screenshot-mode');
    }

    return () => {
      document.documentElement.classList.remove('screenshot-mode');
    };
  }, []);

  // Initialize the application and restore session state
  useEffect(() => {
    let isSubscribed = true;
    let initializationTimer: number | null = null;

    const initializeApp = async () => {
      try {
        console.log('[Initialization] Starting application initialization...', {
          timestamp: new Date().toISOString(),
          environment: import.meta.env.MODE,
          screenshotMode
        });

        // Check session status first
        const sessionResponse = await fetch('/api/session/status');
        if (!sessionResponse.ok) {
          throw new Error(`Session check failed: ${sessionResponse.statusText}`);
        }

        const sessionData = await sessionResponse.json();
        console.log('Session status:', sessionData);

        // Only reset if there's no active session or context
        if (!sessionData.active || !sessionData.hasContext) {
          console.log('Resetting application state...');
          const resetResponse = await fetch('/api/reset', { method: 'POST' });
          if (!resetResponse.ok) {
            throw new Error(`Reset failed: ${resetResponse.statusText}`);
          }
          console.log('Application state reset successfully');
        } else if (sessionData.hasContext && sessionData.promptCount > 0) {
          // If we have existing instructions, trigger AL's initial message
          console.log('Restoring conversation with existing instructions...');
          const chatResponse = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt: sessionData.activePrompts[0] })
          });

          if (!chatResponse.ok) {
            console.error('Failed to restore conversation:', await chatResponse.text());
          }
        }

        // Test OpenAI connection with improved error handling
        console.log('[OpenAI] Testing connection...');
        const openaiResponse = await fetch('/api/test-openai');
        const responseData = await openaiResponse.json();

        console.log('OpenAI test response:', {
          status: openaiResponse.status,
          ok: openaiResponse.ok,
          data: responseData
        });

        if (!openaiResponse.ok || !responseData.success) {
          throw new Error(responseData.error || 'Failed to connect to AI assistant');
        }

        // Ensure loading spinner shows for at least 1 second
        initializationTimer = window.setTimeout(() => {
          if (isSubscribed) {
            console.log('Application initialization completed');
            setAppState('initialized');
          }
        }, 1000);

      } catch (error: any) {
        console.error('Initialization error:', {
          message: error.message,
          stack: error.stack,
          timestamp: new Date().toISOString()
        });

        if (isSubscribed) {
          setAppState('error');
          toast({
            title: 'Error',
            description: error.message || 'Failed to initialize application',
            variant: 'destructive',
          });
        }
      }
    };

    initializeApp();

    return () => {
      isSubscribed = false;
      if (initializationTimer) {
        window.clearTimeout(initializationTimer);
      }
    };
  }, [toast, screenshotMode]);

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