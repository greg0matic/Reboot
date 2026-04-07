import {createContext, useEffect, useState} from "react";
import {createRoot} from "react-dom/client";
import {HashRouter, Route, Routes, useNavigate, useLocation} from "react-router-dom";
import {QueryClientProvider} from "@tanstack/react-query";
import {queryClient} from "./lib/queryClient";
import {Toaster} from "@/components/ui/toaster";
import {ErrorBoundary} from "@/components/ErrorBoundary";
import "./index.css";
import Home from "@/pages/Home";
import StatusPage from "@/pages/StatusPage";
import MyMealsPage from "@/pages/MyMealsPage";
import TrackingPage from "@/pages/TrackingPage";
import GoalsPage from "@/pages/GoalsPage";
import NutritionPage from "@/pages/NutritionPage";
import ExercisePage from "@/pages/ExercisePage";
import DevelopersPage from "@/pages/DevelopersPage";
import PlanPage from "@/pages/PlanPage";
import {createClient} from '@supabase/supabase-js'
import {Auth} from '@supabase/auth-ui-react'
import {ThemeSupa} from '@supabase/auth-ui-shared'
import {ChatProvider} from "@/contexts/ChatContext";
import {AppShell} from "@/components/AppShell";

const supabaseUrl = 'https://liihzcjloeyojdzhyfjw.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxpaWh6Y2psb2V5b2pkemh5Zmp3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Mzk5NzI5NzYsImV4cCI6MjA1NTU0ODk3Nn0._ezMJS1sfWemMGwu4SEzRxSnS2ZPHIHKcUwxnhqcYiY';
const supabase = createClient(supabaseUrl, supabaseAnonKey,
    {
        auth: {
            debug: false
        }
    });
let initialSession = null;


function AppRoutes() {
    const navigate = useNavigate();
    const { hash, pathname, search } = useLocation();
    const [session, setSession] = useState(initialSession);

    // From docs
    useEffect(() => {
        const {
            data: {subscription},
        } = supabase.auth.onAuthStateChange((evt, session) => {
            setSession(session)
            if (evt === "SIGNED_IN") {
                navigate("/");
            }
        })

        return () => subscription.unsubscribe()
    }, [])

    const isCordova = window.location.host === 'localhost' && window.location.port === '';
    const isWeb = window.location.host === 'storage.googleapis.com';
    async function authFetch(url: string, options: any) {
        const opts = options || {};
        const headers = opts.headers || {};
        headers['Authorization'] = `Bearer ${session?.access_token}`;
        opts.headers = headers;
        let base = '';
        if (isCordova || isWeb) {
            base = "https://us-central1-memo-io1.cloudfunctions.net/al";
        }
        const response = await fetch(`${base}${url}`, opts);
        if (response.status === 401) {
            navigate("/auth");
        }
        return response;
    }

    return (<AppShell>
        <Routes>
            <Route index element={<StatusPage authFetch={authFetch}/>}/>
            <Route path="/meal/:mealType/:chatId" element={<Home authFetch={authFetch}/>}/>
            <Route path="/meals" element={<MyMealsPage/>}/>
            <Route path="/tracking" element={<TrackingPage authFetch={authFetch}/>}/>
            <Route path="/goals" element={<GoalsPage/>}/>
            <Route path="/nutrition" element={<NutritionPage/>}/>
            <Route path="/exercise" element={<ExercisePage/>}/>
            <Route path="/developers" element={<DevelopersPage/>}/>
            <Route path="/plan" element={<PlanPage/>}/>
            <Route path="/auth" element={<Auth supabaseClient={supabase} appearance={{theme: ThemeSupa}}/>}/>
        </Routes>
    </AppShell>);
}

// Hash routing is required in cordova
const App: React.FC = () => {
  return (
    <ChatProvider>
      <QueryClientProvider client={queryClient}>
        <HashRouter>
          <AppRoutes />
        </HashRouter>
        <Toaster position="top-right" />
      </QueryClientProvider>
    </ChatProvider>
  );
};

async function run() {
    await supabase.auth.initialize();

    const supaSession = await supabase.auth.getSession();
    initialSession = supaSession.data?.session;

    // Find root element
    const rootElement = document.getElementById("root");
    if (!rootElement) {
        throw new Error("Failed to find root element");
    }

    const root = createRoot(rootElement);
    root.render(App());
}

run();
