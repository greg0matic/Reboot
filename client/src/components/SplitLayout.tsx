import { ReactNode } from 'react';
import {
  PanelGroup,
  Panel,
  PanelResizeHandle,
} from "react-resizable-panels";

interface SplitLayoutProps {
  children: ReactNode[];
}

export function SplitLayout({ children }: SplitLayoutProps) {
  return (
    <PanelGroup
      direction="horizontal"
      className="h-full"
    >
      <Panel
        defaultSize={50}
        minSize={30}
      >
        {children[0]}
      </Panel>

      <PanelResizeHandle className="w-2 bg-border hover:bg-primary/50 transition-colors" />

      <Panel
        defaultSize={50}
        minSize={30}
      >
        {children[1]}
      </Panel>
    </PanelGroup>
  );
}
