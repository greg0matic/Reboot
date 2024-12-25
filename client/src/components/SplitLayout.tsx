import { ReactNode } from 'react';
import {
  PanelGroup,
  Panel,
  PanelResizeHandle,
} from "react-resizable-panels";
import { ChevronsLeft, ChevronsRight } from 'lucide-react';

interface SplitLayoutProps {
  children: ReactNode[];
}

export function SplitLayout({ children }: SplitLayoutProps) {
  return (
    <div className="h-screen w-full">
      <PanelGroup
        direction="horizontal"
        className="h-full"
      >
        <Panel
          defaultSize={50}
          minSize={30}
          className="h-full"
        >
          {children[0]}
        </Panel>

        <PanelResizeHandle className="group w-2 bg-border hover:bg-primary/50 transition-colors relative">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col gap-2">
            <ChevronsLeft className="w-4 h-4 text-gray-400 group-hover:text-gray-600 transition-colors" />
            <ChevronsRight className="w-4 h-4 text-gray-400 group-hover:text-gray-600 transition-colors" />
          </div>
        </PanelResizeHandle>

        <Panel
          defaultSize={50}
          minSize={30}
          className="h-full"
        >
          {children[1]}
        </Panel>
      </PanelGroup>
    </div>
  );
}