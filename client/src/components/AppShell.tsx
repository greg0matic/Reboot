import { ReactNode } from 'react';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="app-shell">
      <div className="app-safe-area" />
      <div className="app-content">
        {children}
      </div>
    </div>
  );
}
