
import React from 'react';

export function ChatMessage({ message }: any) {
  return <><div className="flex justify-end gap-2">
    <div className="flex flex-col items-end max-w-[85%]">
      <div className="rounded-2xl px-4 py-2 shadow-sm mt-2 bg-blue-600 text-white">
        <div className="text-sm text-white -mt-1">You</div>
        <div className="space-y-2">
          <div className="whitespace-pre-wrap">{message.content}</div>
        </div>
      </div>
    </div>
  </div></>;
}
