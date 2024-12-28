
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

  const mockSendMessage = async () => {
    // Mock implementation - doesn't need to do anything
  };

  return (
    <div className="flex flex-col h-full bg-[#F2F6FC] [background-image:radial-gradient(#E2E7F3_1.5px,transparent_1.5px)] [background-size:16px_16px] pt-4 px-4">
      <div className="flex-none space-y-2 mb-2">
        <Card className="p-4 bg-white border-0">
          <div className="font-semibold text-lg mb-2">Now</div>
          <div className="flex items-center">
            <div className="flex-1">
              {isEditingName ? (
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onBlur={handleNameBlur}
                  autoFocus
                  className="font-semibold text-gray-900 h-8 p-0 border-0 focus-visible:ring-0 bg-gray-100"
                />
              ) : (
                <div 
                  onClick={() => setIsEditingName(true)}
                  className="font-semibold text-gray-900 cursor-pointer"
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
                  className="text-base text-gray-600 h-6 p-0 border-0 focus-visible:ring-0 bg-gray-100"
                />
              ) : (
                <div 
                  onClick={() => setIsEditingAge(true)}
                  className="text-base text-gray-600 cursor-pointer"
                >
                  {age}
                </div>
              )}
            </div>
            <img 
              src={defaultAvatar}
              alt="Current"
              className="w-20 h-20 object-cover rounded-lg"
            />
          </div>
        </Card>

        <Card className="p-4 bg-white border-0">
          <div className="font-semibold text-lg mb-2">New You</div>
          <div className="flex items-center">
            <div className="flex-1">
              <div className="font-semibold text-gray-900">Target Weight</div>
              <div className="text-base text-gray-600">Set your goal</div>
            </div>
            <img 
              src={defaultAvatar}
              alt="Goal"
              className="w-20 h-20 object-cover rounded-lg opacity-50"
            />
          </div>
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
