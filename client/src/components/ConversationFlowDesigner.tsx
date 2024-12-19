import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PlusCircle, ArrowRight, Save, Play, List } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface ConversationNode {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  next?: string;
}

interface ConversationFlow {
  id: number;
  name: string;
  description: string;
  nodes: {
    id: number;
    type: 'user' | 'assistant';
    content: string;
    order: number;
  }[];
}

export function ConversationFlowDesigner() {
  const [nodes, setNodes] = useState<ConversationNode[]>([]);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [isSaveDialogOpen, setSaveDialogOpen] = useState(false);
  const [isTestDialogOpen, setTestDialogOpen] = useState(false);
  const [flowName, setFlowName] = useState('');
  const [flowDescription, setFlowDescription] = useState('');
  const [selectedFlow, setSelectedFlow] = useState<string>('');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch saved flows
  const { data: flows = [] } = useQuery<ConversationFlow[]>({
    queryKey: ['/api/flows'],
  });

  // Save flow mutation
  const saveFlow = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/flows', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: flowName,
          description: flowDescription,
          nodes: nodes.map(node => ({
            type: node.type,
            content: node.content,
          })),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save flow');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/flows'] });
      setSaveDialogOpen(false);
      setFlowName('');
      setFlowDescription('');
      toast({
        title: 'Success',
        description: 'Flow saved successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Test flow mutation
  const testFlow = useMutation({
    mutationFn: async (flowId: string) => {
      const response = await fetch(`/api/flows/${flowId}/test`, {
        method: 'POST',
      });

      if (!response.ok) {
        throw new Error('Failed to test flow');
      }

      return response.json();
    },
    onSuccess: (data) => {
      setTestDialogOpen(false);
      toast({
        title: 'Flow Test Results',
        description: 'Check the console for test results',
      });
      console.log('Flow test results:', data.responses);
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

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

  const handleSaveFlow = () => {
    if (!flowName.trim()) {
      toast({
        title: 'Error',
        description: 'Flow name is required',
        variant: 'destructive',
      });
      return;
    }

    if (!nodes.length) {
      toast({
        title: 'Error',
        description: 'Add at least one node to the flow',
        variant: 'destructive',
      });
      return;
    }

    saveFlow.mutate();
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
              onClick={() => setSaveDialogOpen(true)}
            >
              <Save className="h-4 w-4 mr-2" />
              Save Flow
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setTestDialogOpen(true)}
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

      {/* Save Flow Dialog */}
      <Dialog open={isSaveDialogOpen} onOpenChange={setSaveDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save Conversation Flow</DialogTitle>
            <DialogDescription>
              Give your flow a name and description to save it
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Input
                placeholder="Flow name"
                value={flowName}
                onChange={(e) => setFlowName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Input
                placeholder="Flow description (optional)"
                value={flowDescription}
                onChange={(e) => setFlowDescription(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleSaveFlow}>
              Save Flow
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Test Flow Dialog */}
      <Dialog open={isTestDialogOpen} onOpenChange={setTestDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Test Conversation Flow</DialogTitle>
            <DialogDescription>
              Select a flow to test
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <Select
              value={selectedFlow}
              onValueChange={setSelectedFlow}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a flow" />
              </SelectTrigger>
              <SelectContent>
                {flows.map((flow) => (
                  <SelectItem key={flow.id} value={flow.id.toString()}>
                    {flow.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button
              onClick={() => testFlow.mutate(selectedFlow)}
              disabled={!selectedFlow}
            >
              Start Test
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
