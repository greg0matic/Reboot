
import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import defaultAvatar from '../assets/default_avatar.svg';
import { Send } from 'lucide-react';

export default function GoalsPage() {
  const [messages, setMessages] = useState([]);
  const [isEditingName, setIsEditingName] = useState(false);
  const [isEditingAge, setIsEditingAge] = useState(false);
  const [name, setName] = useState('Name');
  const [age, setAge] = useState('Age');

  const handleNameBlur = () => {
    setIsEditingName(false);
    if (!name.trim()) setName('Name');
  };

  const handleAgeBlur = () => {
    setIsEditingAge(false);
    if (!age.trim()) setAge('Age');
  };

  const mockSendMessage = async (message: string) => {
    // Mock implementation - doesn't need to do anything
  };

  return (
    <div className="flex flex-col h-full bg-[#F2F6FC] [background-image:radial-gradient(#E2E7F3_1.5px,transparent_1.5px)] [background-size:16px_16px]">
      <div className="flex-none p-4">
        <Card className="p-2 bg-white border-0 relative">
        <img 
          src={defaultAvatar}
          alt="Profile"
          className="absolute top-2 right-2 w-24 h-24 object-cover rounded-lg"
        />
        {isEditingName ? (
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={handleNameBlur}
            autoFocus
            className="font-semibold text-gray-900 mb-1 text-xl h-8 p-0 border-0 focus-visible:ring-0 w-48 bg-gray-100"
          />
        ) : (
          <div 
            onClick={() => setIsEditingName(true)}
            className="font-semibold text-gray-900 mb-1 text-xl cursor-pointer"
          >
            {name}
          </div>
        )}
        {isEditingAge ? (
          <Input
            value={age}
            onChange={(e) => setAge(e.target.value)}
            onBlur={handleAgeBlur}
            autoFocus
            className="text-base text-gray-600 h-6 p-0 border-0 focus-visible:ring-0 w-48 bg-gray-100"
          />
        ) : (
          <div 
            onClick={() => setIsEditingAge(true)}
            className="text-base text-gray-600 cursor-pointer"
          >
            {age}
          </div>
        )}
      </Card>
      </div>
      <div className="flex-1 flex flex-col">
        <div className="flex-1 p-4 pt-6 space-y-4 min-h-0">
          <Card className="flex-1 bg-white p-4 h-[calc(50%-2rem)] border-0">
            <h2 className="font-semibold text-gray-900">You Now</h2>
          </Card>
          <Card className="flex-1 bg-white p-4 h-[calc(50%-2rem)] border-0">
            <h2 className="font-semibold text-gray-900">New You</h2>
          </Card>
        </div>
        <div className="flex-1 overflow-y-auto mobile-frame-content">
          <div className="min-h-full p-4 space-y-4">
            {messages.map((message, i) => (
              <div key={i} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'} gap-2`}>
                <div className={`flex flex-col ${message.role === 'user' ? 'items-end max-w-[85%]' : 'items-start w-[95%]'}`}>
                  <div className={`rounded-2xl px-4 py-3 shadow-sm mt-2 ${
                    message.role === 'user' ? 'bg-gradient-to-r from-blue-400 to-blue-500 text-white' : 'bg-white'
                  }`}>
                    <div className={`whitespace-pre-wrap ${message.role === 'assistant' ? 'text-gray-900' : ''}`}>
                      {message.content}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="p-4 border-t border-gray-200/10">
          <form onSubmit={(e) => {
            e.preventDefault();
            // Add message handling logic here when needed
          }}>
            <div className="relative">
              <textarea
                placeholder="Send a message..."
                className="w-full resize-none bg-white rounded-xl pl-4 pr-12 py-3 focus:outline-none border-0 text-gray-900 placeholder-gray-500"
                rows={1}
              />
              <button
                type="submit"
                className="absolute right-2 bottom-2.5 p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-gray-900 hover:text-gray-700"
              >
                <Send className="h-5 w-5" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
