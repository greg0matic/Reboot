import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import defaultAvatar from '../assets/default_avatar.svg';
import bodyNow from '../assets/man 1.jpg';
import bodyImage2 from '../assets/man 2.jpg';
import bodyImage3 from '../assets/man 3.jpg';
import bodyImage4 from '../assets/man 4.jpg';
import bodyImage5 from '../assets/man 5.jpg';
import bodyImage6 from '../assets/man 6.jpg';
import bodyImage7 from '../assets/man 7.jpg';
import { Send } from 'lucide-react';

export default function GoalsPage() {
  const [messages, setMessages] = useState([]);
  const [isEditingName, setIsEditingName] = useState(false);
  const [isEditingAge, setIsEditingAge] = useState(false);
  const [name, setName] = useState('Name');
  const [age, setAge] = useState('Age');
  const [sliderValue, setSliderValue] = useState(7);

  const bodyImages = {
    1: bodyNow,
    2: bodyImage2,
    3: bodyImage3,
    4: bodyImage4,
    5: bodyImage5,
    6: bodyImage6,
    7: bodyImage7
  };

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
      <div className="flex-none p-2">
        <Card className="p-2 bg-white border-0 relative h-24">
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
      <div className="flex-1 grid grid-rows-2 gap-4 p-2">
        <Card className="bg-white p-4 border-0">
          <h2 className="font-semibold text-gray-900 mb-2">You Now</h2>
          <div className="flex justify-start h-[calc(100%-2rem)]">
            <img 
              src={bodyNow} 
              alt="Current body shape" 
              style={{ height: '200px', width: 'auto' }}
              className="object-contain" 
            />
          </div>
        </Card>
        <Card className="bg-white p-4 border-0">
          <h2 className="font-semibold text-gray-900 mb-4">New You</h2>
          <div className="flex justify-between items-center h-[200px]">
            <img 
              src={bodyImages[sliderValue as keyof typeof bodyImages]} 
              alt="Target body shape"
              style={{ height: '200px', width: 'auto' }}
              className="object-contain"
            />
            <div className="pr-4">
              <Slider
                defaultValue={[7]}
                max={7}
                min={1}
                step={1}
                orientation="vertical"
                dir="rtl"
                className="h-[200px] flex flex-col justify-center"
                onValueChange={(value) => setSliderValue(value[0])}
              />
            </div>
          </div>
        </Card>
      </div>
      <div className="flex-none p-4">
        <form onSubmit={(e) => {
          e.preventDefault();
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
  );
}