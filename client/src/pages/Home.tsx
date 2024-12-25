') || trimmedLine.startsWith('`')) {
        inCodeBlock = !inCodeBlock;
        if (!inCodeBlock && currentBlock) {
          try {
            const jsonContent = JSON.parse(currentBlock);
            if (jsonContent.text && jsonContent.value) {
              bubbles.push({
                type: 'option',
                text: jsonContent.text,
                value: jsonContent.value,
                style: jsonContent.style || 'default'
              });
            }
          } catch (err) {
            // Not valid JSON, ignore
          }
          currentBlock = '';
        }
        continue;
      }

      // Collect content inside code blocks
      if (inCodeBlock) {
        currentBlock += trimmedLine + '\n';
        continue;
      }

      // Handle inline JSON objects
      if (trimmedLine.startsWith('{') && trimmedLine.endsWith('}')) {
        try {
          const parsed = JSON.parse(trimmedLine);
          if (parsed.text && parsed.value) {
            bubbles.push({
              type: 'option',
              text: parsed.text,
              value: parsed.value,
              style: parsed.style || 'default'
            });
          }
        } catch (err) {
          // Not valid JSON, ignore
        }
      }
    }

    return bubbles;
  } catch (error) {
    console.warn('Failed to parse bubble options:', error);
    return [];
  }
}

export default function Home() {
  const [prompt, setPrompt] = useState('');
  const [chatHistory, setChatHistory] = useState<Message[]>([]);
  const { toast } = useToast();

  // Save template mutation
  const saveTemplate = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: Date.now().toString(),
          name: 'Custom Instructions',
          description: 'Saved custom instructions',
          content: prompt,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save instructions');
      }

      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Instructions saved successfully',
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

  const handleSendMessage = async (message: string) => {
    if (!message.trim()) return;

    // Add user message to chat history
    setChatHistory(prev => [...prev, { role: 'user', content: message }]);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, message }),
      });

      if (!response.ok) {
        throw new Error('Failed to get response from server');
      }

      const data = await response.json();

      // Extract bubble options from the response
      const bubbles = extractBubbleOptions(data.response);

      // Clean the content by removing JSON objects and formatting
      const cleanContent = data.response
        .split('\n')
        .filter(line => {
          const trimmed = line.trim();
          return !(
            trimmed.startsWith('