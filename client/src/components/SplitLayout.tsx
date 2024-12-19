import { ReactNode } from 'react';
import {
  PanelGroup,
  Panel as ResizablePanel,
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
      <ResizablePanel
        defaultSize={50}
        minSize={30}
      >
        {children[0]}
      </ResizablePanel>

      <PanelResizeHandle className="w-2 bg-border hover:bg-primary/50 transition-colors" />

      <ResizablePanel
        defaultSize={50}
        minSize={30}
      >
        {children[1]}
      </ResizablePanel>
    </PanelGroup>
  );
}
