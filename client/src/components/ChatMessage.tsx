
import React from 'react';

interface ChatMessageProps {
  content: string;
}

export function ChatMessage({ content }: ChatMessageProps) {
  // Split content by JSON blocks
  const parts = content.split('{');

  if (parts.length === 1) {
    return <p className="whitespace-pre-wrap">{content}</p>;
  }

  const components = [];
  let lastIndex = 0;

  for (let i = 0; i < parts.length; i++) {
    // Add text content before JSON block
    if (i === 0 && parts[i].trim()) {
      components.push(
        <p key={`text-${i}`} className="whitespace-pre-wrap">
          {parts[i]}
        </p>
      );
    } else if (i > 0) {
      try {
        // Try to parse JSON block
        const jsonPart = '{' + parts[i];
        const jsonObj = JSON.parse(jsonPart);
        components.push(
          <pre key={`json-${i}`} className="bg-gray-100 p-2 rounded my-2">
            {JSON.stringify(jsonObj, null, 2)}
          </pre>
        );
      } catch {
        // If not valid JSON, treat as regular text
        components.push(
          <p key={`text-${i}`} className="whitespace-pre-wrap">
            {'{' + parts[i]}
          </p>
        );
      }
    }
  }

  return <>{components}</>;
}
