
import React, { useState } from 'react';
import { ChatInterface } from '@/components/ChatInterface';
import type { Message } from '@/components/ChatInterface';
import { MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function StatusPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const handleSendMessage = async (message: string) => {
    const newMessage: Message = { role: 'user', content: message };
    setMessages(prev => [...prev, newMessage]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    setIsLoading(true);
    try {
      await handleSendMessage(input);
      setInput('');
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-auto bg-[#F2F6FC] [background-image:radial-gradient(#E2E7F3_1.5px,transparent_1.5px)] [background-size:16px_16px]">
        <div className="p-4 space-y-6">
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="bg-black text-white w-12 h-12 rounded-full flex items-center justify-center mx-auto text-2xl font-bold">
              Y
            </div>
            <h1 className="text-3xl font-bold">On a roll!</h1>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-4">
            {/* This Week Card */}
            <div className="bg-blue-500 text-white p-4 rounded-xl">
              <div className="text-lg font-semibold mb-2">This Week</div>
              <div className="text-4xl font-bold mb-3">75%</div>
              <div className="text-sm mb-1">deficit tracking</div>
              <ul className="text-sm space-y-1">
                <li>• 1 day over target</li>
                <li>• No surplus days</li>
                <li>• 50% fewer snacks</li>
                <li>• No deserts</li>
                <li>• 50% less carbs</li>
              </ul>
            </div>

            {/* Right Column Stats */}
            <div className="space-y-4">
              <div className="bg-black text-white p-2 rounded-lg text-center">
                Meals
              </div>
              <div className="bg-blue-100 p-4 rounded-xl">
                <div className="text-sm mb-1">Today</div>
                <div className="text-4xl font-bold">350 <span className="text-lg">cal</span></div>
                <div className="text-sm">available today</div>
              </div>
              <div className="bg-black text-white p-3 rounded-lg">
                <div>Inspiration</div>
                <div className="text-sm">1 new, 2 unread</div>
              </div>
            </div>
          </div>

          {/* Progress Section */}
          <div>
            <h2 className="text-3xl font-bold mb-4">Right on track!</h2>
            <div className="mb-2">Weeks 1 - 10</div>
            <div className="flex justify-between items-baseline mb-2">
              <div>
                <div className="text-4xl font-bold">1.6 <span className="text-xl">lbs</span></div>
                <div className="text-sm text-gray-600">lost last week</div>
              </div>
              <div className="text-right">
                <div className="text-4xl font-bold">9.4 <span className="text-xl">lbs</span></div>
                <div className="text-sm text-gray-600">lost in total</div>
              </div>
            </div>
            {/* Simple line chart representation */}
            <div className="h-20 w-full flex items-center">
              <svg className="w-full" viewBox="0 0 100 40">
                <path
                  d="M10,30 L20,28 L30,25 L40,22 L50,18 L60,15 L70,12 L80,8 L90,5"
                  fill="none"
                  stroke="#0EA5E9"
                  strokeWidth="2"
                />
                <circle cx="90" cy="5" r="3" fill="#0EA5E9" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-gray-200">
        <form onSubmit={handleSubmit}>
          <div className="relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Chat with your coach..."
              className="w-full resize-none bg-white rounded-xl pl-4 pr-12 py-3 focus:outline-none border-0 text-gray-900 placeholder-gray-500"
              rows={1}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
            />
            <button
              type="submit"
              disabled={isLoading}
              className="absolute right-2 bottom-2.5 p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-gray-900 hover:text-gray-700 disabled:opacity-50"
            >
              {isLoading ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-900 border-t-transparent" />
              ) : (
                <MessageCircle className="h-5 w-5" />
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
