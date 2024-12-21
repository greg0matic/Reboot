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
  const { toast } = useToast();

  useEffect(() => {
    const initializeApp = async () => {
      try {
        console.log('[Initialization] Starting application initialization...', {
          timestamp: new Date().toISOString(),
          environment: import.meta.env.MODE
        });
        
        // Test OpenAI connection first with detailed error handling
        console.log('[OpenAI] Testing connection...', {
          timestamp: new Date().toISOString()
        });
        console.log('Testing OpenAI connection...');
        const openaiResponse = await fetch('/api/test-openai');
        const responseData = await openaiResponse.json();
        
        console.log('OpenAI test response:', {
          status: openaiResponse.status,
          ok: openaiResponse.ok,
          data: responseData
        });
        
        if (!openaiResponse.ok || !responseData.success) {
          console.error('OpenAI connection error details:', {
            status: openaiResponse.status,
            statusText: openaiResponse.statusText,
            data: responseData,
            error: responseData.error,
            details: responseData.details
          });
          
          throw new Error(responseData.error || 'Failed to connect to AI assistant');
        }

        // Additional verification of the response format
        if (!responseData.details?.choices?.[0]?.message?.content) {
          throw new Error('Invalid response format from AI assistant');
        }
        
        console.log('OpenAI connection verified:', responseData);

        // Check session status
        const sessionResponse = await fetch('/api/session/status');
        if (!sessionResponse.ok) {
          throw new Error(`Session check failed: ${sessionResponse.statusText}`);
        }

        const sessionData = await sessionResponse.json();
        console.log('Session status:', sessionData);

        if (!sessionData.active || !sessionData.hasContext) {
          console.log('Resetting application state...');
          const resetResponse = await fetch('/api/reset', { method: 'POST' });
          if (!resetResponse.ok) {
            throw new Error(`Reset failed: ${resetResponse.statusText}`);
          }
          console.log('Application state reset successfully');
        }

        // Ensure loading spinner shows for at least 1 second
        await new Promise(resolve => setTimeout(resolve, 1000));
        console.log('Application initialization completed');
        setAppState('initialized');
      } catch (error: any) {
        console.error('Initialization error:', {
          message: error.message,
          stack: error.stack,
          timestamp: new Date().toISOString()
        });
        setAppState('error');
        toast({
          title: 'Error',
          description: error.message || 'Failed to initialize application',
          variant: 'destructive',
        });
      }
    };

    initializeApp();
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