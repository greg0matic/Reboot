
import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import defaultAvatar from '../assets/default_avatar.svg';
import { ChatInterface } from '@/components/ChatInterface';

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
      <div className="flex-1">
        <ChatInterface
          messages={messages}
          onSendMessage={mockSendMessage}
        />
      </div>
    </div>
  );
}
