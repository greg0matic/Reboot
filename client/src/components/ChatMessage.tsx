
import React from 'react';

export function ChatMessage({ message }: any) {
  return <><div className="flex justify-end gap-2">
    <div className="flex flex-col items-end max-w-[85%]">
      <div className="!bg-white !text-gray-900 rounded-xl px-4 py-2 shadow-sm mt-2 border border-gray-200">
        <div className="space-y-2">
          <div className="whitespace-pre-wrap">{message.content}</div>
        </div>
      </div>
    </div>
  </div></>;
}
