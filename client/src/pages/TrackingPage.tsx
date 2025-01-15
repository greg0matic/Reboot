
import { useState } from 'react';
import { CalorieHistory } from '@/components/CalorieHistory';
import { Input } from '@/components/ui/input';
import { MessageCircle } from 'lucide-react';

// Sample data - you'll want to fetch this from your API
const sampleData = [
  { day: 'Mon', date: '2024-01-01', calories: 2100, target: 2000 },
  { day: 'Tue', date: '2024-01-02', calories: 1800, target: 2000 },
  { day: 'Wed', date: '2024-01-03', calories: 2300, target: 2000 },
  { day: 'Thu', date: '2024-01-04', calories: 1950, target: 2000 },
  { day: 'Fri', date: '2024-01-05', calories: 2200, target: 2000 },
];

export default function TrackingPage() {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    setIsLoading(true);
    try {
      // Handle message sending logic here
      setInput('');
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#F5F5F5] [background-image:radial-gradient(#E0E0E0_1.5px,transparent_1.5px)] [background-size:16px_16px]">
      <div className="flex-1 overflow-y-auto p-4">
        <CalorieHistory data={sampleData} />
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
