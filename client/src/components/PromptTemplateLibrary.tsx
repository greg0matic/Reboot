import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { defaultTemplates, type PromptTemplate } from '@/lib/defaultTemplates';

interface PromptTemplateLibraryProps {
  onSelectTemplate: (template: PromptTemplate) => void;
  currentPrompt: string;
}

export function PromptTemplateLibrary({
  onSelectTemplate,
  currentPrompt,
}: PromptTemplateLibraryProps) {
  const [selectedTemplate, setSelectedTemplate] = useState<PromptTemplate | null>(null);

  const handleTemplateSelect = (templateId: string) => {
    console.log('Template selected:', templateId);
    const template = defaultTemplates.find((t) => t.id === templateId);
    if (template) {
      console.log('Found template:', template);
      setSelectedTemplate(template);
    }
  };

  const handleApplyTemplate = () => {
    if (selectedTemplate) {
      onSelectTemplate(selectedTemplate);
    }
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
          <Select onValueChange={handleTemplateSelect}>
            <SelectTrigger>
              <SelectValue placeholder="Select a template" />
            </SelectTrigger>
            <SelectContent>
              {defaultTemplates.map((template) => (
                <SelectItem key={template.id} value={template.id}>
                  {template.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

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
    </Card>
  );
}
