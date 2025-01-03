
import React, { useState } from 'react';
import { ChatInterface } from '@/components/ChatInterface';
import type { Message } from '@/components/ChatInterface';

export default function StatusPage() {
  const [messages, setMessages] = useState<Message[]>([]);

  const handleSendMessage = async (message: string) => {
    // Message handling logic here
  };

  return (
    <div className="flex flex-col h-full bg-[#F2F6FC] [background-image:radial-gradient(#E2E7F3_1.5px,transparent_1.5px)] [background-size:16px_16px]">
      <div className="flex-1 overflow-y-auto">
        <div className="p-4 space-y-4">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-black text-white text-4xl font-bold mt-8 mb-4">Y</div>
            <div>
              <h1 className="text-4xl font-bold mb-8 text-gray-900">On a roll!</h1>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-blue-500 text-white p-4 rounded-xl">
              <h2 className="text-xl mb-2">This Week</h2>
              <div className="text-5xl font-bold mb-2">75%</div>
              <div className="mb-1">deficit tracking</div>
              <ul className="text-sm space-y-1">
                <li>• 1 day over target</li>
                <li>• No surplus days</li>
                <li>• 50% fewer snacks</li>
                <li>• No deserts</li>
                <li>• 50% less carbs</li>
              </ul>
            </div>

            <div className="text-3xl font-bold mb-4 mt-6">Right on track!</div>

            <div className="space-y-4">
              <div>
                <h3 className="text-gray-600 mb-1">Meals</h3>
                <div className="bg-white rounded-xl p-4 shadow">
                  <div className="text-sm text-gray-600">Today</div>
                  <div className="text-4xl font-bold">350</div>
                  <div className="text-sm text-gray-600">cal available today</div>
                </div>
              </div>

              <div>
                <h3 className="text-gray-600 mb-1">Inspiration</h3>
                <div className="bg-white rounded-xl p-4 shadow">
                  <div className="text-sm text-gray-600">1 new, 2 unread</div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8">
            <h2 className="text-3xl font-bold mb-2">Right on track!</h2>
            <div className="text-gray-600 mb-4">Weeks 1 - 10</div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-4xl font-bold">1.6</div>
                <div className="text-sm text-gray-600">lbs lost last week</div>
              </div>
              <div>
                <div className="text-4xl font-bold">9.4</div>
                <div className="text-sm text-gray-600">lbs lost in total</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="flex-none p-4">
        <ChatInterface messages={messages} onSendMessage={handleSendMessage} />
      </div>
    </div>
  );
}
