import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Save } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRef } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { PromptTemplate } from '@/lib/defaultTemplates';

interface PromptTemplateLibraryProps {
  onSelectTemplate: (template: PromptTemplate) => void;
  currentPrompt: string;
}

export function PromptTemplateLibrary({
  onSelectTemplate,
  currentPrompt,
}: PromptTemplateLibraryProps) {
  const [selectedTemplate, setSelectedTemplate] = useState<PromptTemplate | null>(null);
  const [isNewTemplateDialogOpen, setNewTemplateDialogOpen] = useState(false);
  const [newTemplate, setNewTemplate] = useState({
    name: '',
    description: '',
    content: '',
  });
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch templates
  const { data: templates = [] as PromptTemplate[] } = useQuery<PromptTemplate[]>({
    queryKey: ['/api/templates'],
  });

  // Save template mutation
  // Delete template mutation
  const deleteTemplate = useMutation({
    mutationFn: async (templateId: string) => {
      const response = await fetch(`/api/templates/${templateId}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        throw new Error('Failed to delete template');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/templates'] });
      toast({
        title: 'Success',
        description: 'Template deleted successfully',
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

  const saveTemplate = useMutation({
    mutationFn: async (template: Omit<PromptTemplate, 'id'>) => {
      if (!template.name.trim() || !template.description.trim() || !template.content.trim()) {
        throw new Error('All fields are required');
      }

      const response = await fetch('/api/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(template),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to save template');
      }
      
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/templates'] });
      setNewTemplateDialogOpen(false);
      setNewTemplate({ name: '', description: '', content: '' });
      toast({
        title: 'Success',
        description: 'Template saved successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to save template',
        variant: 'destructive',
      });
    },
  });

  const handleTemplateSelect = (templateId: string) => {
    const template = templates.find((t: PromptTemplate) => t.id === templateId);
    if (template) {
      setSelectedTemplate(template);
    }
  };

  const handleApplyTemplate = () => {
    if (selectedTemplate) {
      onSelectTemplate(selectedTemplate);
    }
  };

  const handleSaveCurrentAsTemplate = () => {
    setNewTemplate({
      name: '',
      description: '',
      content: currentPrompt,
    });
    setNewTemplateDialogOpen(true);
  };

  const handleSaveNewTemplate = () => {
    saveTemplate.mutate(newTemplate);
  };

  return (
    <Card className="mb-4">
      <CardHeader>
        <CardTitle className="text-lg">Prompt Templates</CardTitle>
        <CardDescription>
          Choose from pre-defined templates or save your current prompt
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex gap-2">
            <div className="flex-1">
              <Select onValueChange={handleTemplateSelect}>
              <SelectTrigger>
                <SelectValue placeholder="Select a template" />
              </SelectTrigger>
              <SelectContent>
                {templates.map((template: PromptTemplate) => (
                  <SelectItem key={template.id} value={template.id} className="flex justify-between items-center pr-8">
                    <span>{template.name}</span>
                    {!template.id.startsWith('default-') && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="ml-2 h-6 px-2 text-destructive"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (window.confirm('Are you sure you want to delete this template?')) {
                            deleteTemplate.mutate(template.id);
                          }
                        }}
                      >
                        Delete
                      </Button>
                    )}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            </div>
            <Button
              variant="outline"
              size="icon"
              onClick={handleSaveCurrentAsTemplate}
              title="Save current prompt as template"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          {selectedTemplate && (
            <>
              <ScrollArea className="h-[100px] w-full rounded-md border p-4">
                <p className="text-sm text-muted-foreground">
                  {selectedTemplate.description}
                </p>
              </ScrollArea>
              <Button
                onClick={handleApplyTemplate}
                className="w-full"
              >
                Apply Template
              </Button>
            </>
          )}
        </div>
      </CardContent>

      <Dialog open={isNewTemplateDialogOpen} onOpenChange={setNewTemplateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save as Template</DialogTitle>
            <DialogDescription>
              Create a new template from your current prompt
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Input
                placeholder="Template name"
                value={newTemplate.name}
                onChange={(e) => setNewTemplate({ ...newTemplate, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Textarea
                placeholder="Template description"
                value={newTemplate.description}
                onChange={(e) => setNewTemplate({ ...newTemplate, description: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleSaveNewTemplate}>
              <Save className="h-4 w-4 mr-2" />
              Save Template
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
