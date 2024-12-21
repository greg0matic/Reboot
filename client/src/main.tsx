import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import App from './App';
import "./index.css";

// Create loading spinner HTML
const loadingSpinner = `
  <div class="loading-overlay">
    <div class="loading-container">
      <svg 
        class="loading-spinner"
        viewBox="0 0 120 120" 
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle
          cx="60"
          cy="60"
          r="54"
          stroke="rgba(255, 255, 255, 0.2)"
          strokeWidth="8"
          fill="none"
        />
        <circle
          cx="60"
          cy="60"
          r="54"
          stroke="white"
          strokeWidth="8"
          fill="none"
          strokeDasharray="85 255"
          strokeLinecap="round"
        />
      </svg>
      <div class="loading-text">
        Initializing...
      </div>
    </div>
  </div>
`;

// Find root element
const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Failed to find root element");
}

// Insert loading spinner before React hydration
rootElement.innerHTML = loadingSpinner;

// Initialize React after a small delay to ensure loading spinner is visible
setTimeout(() => {
  const root = createRoot(rootElement);
  root.render(
    <StrictMode>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <App />
          <Toaster />
        </QueryClientProvider>
      </ErrorBoundary>
    </StrictMode>
  );
}, 0);
