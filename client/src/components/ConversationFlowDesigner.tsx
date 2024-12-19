import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PlusCircle, ArrowRight, Save, Play } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

interface ConversationNode {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  next?: string;
}

interface ConversationFlowDesignerProps {
  onSaveFlow: (nodes: ConversationNode[]) => void;
  onTestFlow: (nodes: ConversationNode[]) => void;
}

export function ConversationFlowDesigner({ onSaveFlow, onTestFlow }: ConversationFlowDesignerProps) {
  const [nodes, setNodes] = useState<ConversationNode[]>([]);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);

  const addNode = (type: 'user' | 'assistant') => {
    const newNode: ConversationNode = {
      id: `node-${Date.now()}`,
      type,
      content: '',
    };
    setNodes([...nodes, newNode]);
    setSelectedNode(newNode.id);
  };

  const updateNodeContent = (id: string, content: string) => {
    setNodes(nodes.map(node => 
      node.id === id ? { ...node, content } : node
    ));
  };

  const linkNodes = (fromId: string, toId: string) => {
    setNodes(nodes.map(node =>
      node.id === fromId ? { ...node, next: toId } : node
    ));
  };

  return (
    <Card className="h-full rounded-none">
      <CardHeader>
        <CardTitle className="flex justify-between items-center">
          <span>Conversation Flow Designer</span>
          <div className="space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onSaveFlow(nodes)}
            >
              <Save className="h-4 w-4 mr-2" />
              Save Flow
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onTestFlow(nodes)}
            >
              <Play className="h-4 w-4 mr-2" />
              Test Flow
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => addNode('user')}
            >
              <PlusCircle className="h-4 w-4 mr-2" />
              Add User Message
            </Button>
            <Button
              variant="outline"
              onClick={() => addNode('assistant')}
            >
              <PlusCircle className="h-4 w-4 mr-2" />
              Add Assistant Response
            </Button>
          </div>

          <ScrollArea className="h-[calc(100vh-250px)]">
            <div className="space-y-4">
              {nodes.map((node, index) => (
                <div key={node.id} className="flex items-start gap-4">
                  <div className="flex-1">
                    <Card
                      className={`${
                        selectedNode === node.id ? 'ring-2 ring-primary' : ''
                      } ${
                        node.type === 'user' ? 'bg-primary/10' : 'bg-secondary/10'
                      }`}
                    >
                      <CardHeader>
                        <CardTitle className="text-sm">
                          {node.type === 'user' ? 'User Message' : 'Assistant Response'}
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <Input
                          value={node.content}
                          onChange={(e) => updateNodeContent(node.id, e.target.value)}
                          placeholder={`Enter ${node.type === 'user' ? 'message' : 'response'}...`}
                        />
                      </CardContent>
                    </Card>
                  </div>
                  {index < nodes.length - 1 && (
                    <div className="mt-8">
                      <ArrowRight className="h-6 w-6" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>
      </CardContent>
    </Card>
  );
}
