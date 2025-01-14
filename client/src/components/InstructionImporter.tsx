
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

interface InstructionImporterProps {
  onImportSuccess: (instructions: string) => void;
}

export function InstructionImporter({ onImportSuccess }: InstructionImporterProps) {
  const [isImporting, setIsImporting] = useState(false);
  const { toast } = useToast();

  const handleImportInstructions = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      console.error('[Instructions Import] Error: No file selected');
      toast({
        title: 'Import Failed',
        description: 'No file was selected',
        variant: 'destructive',
      });
      return;
    }

    setIsImporting(true);
    try {
      console.error('[Instructions Import] Starting import:', {
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size,
        timestamp: new Date().toISOString()
      });

      const content = await file.text();
      if (!content.trim()) {
        throw new Error('File is empty');
      }

      console.error('[Instructions Import] Successfully read file:', {
        contentLength: content.length,
        timestamp: new Date().toISOString()
      });

      // Reset chat context
      await fetch('/api/chat/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      // Apply new instructions
      const chatResponse = await fetch('/api/chat/instructions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          instructions: content,
          filename: file.name,
          timestamp: new Date().getTime(),
        }),
      });

      if (!chatResponse.ok) {
        const errorText = await chatResponse.text();
        throw new Error(
          `Failed to apply instructions: ${
            errorText ? JSON.parse(errorText).error || errorText : 'Server error'
          }`
        );
      }

      console.error('[Instructions Import] Successfully applied instructions');
      
      onImportSuccess(content);
      toast({
        title: 'Success',
        description: 'Instructions imported successfully',
      });

    } catch (error: any) {
      console.error('[Instructions Import] Error:', {
        error: error.message,
        timestamp: new Date().toISOString()
      });
      
      toast({
        title: 'Import Failed',
        description: error.message || 'Failed to import instructions',
        variant: 'destructive',
      });
    } finally {
      setIsImporting(false);
      if (event.target) {
        event.target.value = '';
      }
    }
  };

  return (
    <div>
      <input
        type="file"
        accept=".txt,.json"
        onChange={handleImportInstructions}
        className="hidden"
        id="instruction-file-input"
        disabled={isImporting}
      />
      <Button 
        variant="outline"
        onClick={() => document.getElementById('instruction-file-input')?.click()}
        disabled={isImporting}
      >
        {isImporting ? 'Importing...' : 'Import Instructions'}
      </Button>
    </div>
  );
}
