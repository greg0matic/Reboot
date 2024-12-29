
import { useState } from 'react';
import { MessageCircle } from 'lucide-react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const Message = ({ role, content }: Message) => (
  <div className={`p-2 my-2 rounded-lg ${role === 'user' ? 'bg-blue-100' : 'bg-gray-200'}`}>
    {content}
  </div>
);

export default function MyMealsPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');

  const handleSendMessage = async (message: string) => {
    const newMessage: Message = { role: 'user', content: message };
    const botResponse: Message = { role: 'assistant', content: 'This is a mock response.' };
    setMessages(prev => [...prev, newMessage, botResponse]);
    setInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    handleSendMessage(input);
  };

  return (
    <div className="flex flex-col min-h-[calc(100vh-env(safe-area-inset-top)-env(safe-area-inset-bottom))] bg-[#F2F6FC] [background-image:radial-gradient(#E2E7F3_1.5px,transparent_1.5px)] [background-size:16px_16px]">
      <div className="flex-1"></div>
      <div className="p-4 border-t border-gray-200/10">
        <div className="max-h-[200px] overflow-y-auto mb-4">
          {messages.map((msg, index) => (
            <Message key={index} {...msg} />
          ))}
        </div>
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
              className="absolute right-2 bottom-2.5 p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-gray-900 hover:text-gray-700"
            >
              <MessageCircle className="h-5 w-5" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
