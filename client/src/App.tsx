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
  const [initError, setInitError] = useState<string | null>(null);
  const { toast } = useToast();

  // Initialize the application
  useEffect(() => {
    let isSubscribed = true;
    let initializationTimer: number | null = null;

    const initializeApp = async () => {
      try {
        console.log('Starting application initialization...');

        // Check API health
        const healthResponse = await fetch('/api/health');
        if (!healthResponse.ok) {
          throw new Error('API health check failed');
        }
        const healthData = await healthResponse.json();
        console.log('Health check successful:', healthData);

        // Check nutrition tracking status
        const nutritionResponse = await fetch('/api/nutrition/status');
        if (!nutritionResponse.ok) {
          throw new Error('Nutrition tracking service unavailable');
        }
        const nutritionData = await nutritionResponse.json();
        console.log('Nutrition service status:', nutritionData);

        if (isSubscribed) {
          // Ensure loading spinner shows for at least 1 second
          initializationTimer = window.setTimeout(() => {
            console.log('Application initialization completed');
            setAppState('initialized');
          }, 1000);
        }
      } catch (error: any) {
        console.error('Initialization error:', {
          message: error.message,
          stack: error.stack,
          timestamp: new Date().toISOString()
        });

        if (isSubscribed) {
          setInitError(error.message);
          setAppState('error');
          toast({
            title: 'Initialization Error',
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
  }, [toast]);

  if (appState === 'loading') {
    return <LoadingSpinner />;
  }

  if (appState === 'error') {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="pt-6">
            <div className="flex mb-4 gap-2">
              <AlertCircle className="h-8 w-8 text-red-500" />
              <h1 className="text-2xl font-bold text-gray-900">Initialization Failed</h1>
            </div>
            <p className="mt-4 text-sm text-gray-600">
              {initError || 'An unexpected error occurred. Please try refreshing the page.'}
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