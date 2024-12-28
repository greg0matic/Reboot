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
import { MessageCircle, Save } from 'lucide-react';

export default function GoalsPage() {
  const [messages, setMessages] = useState([]);
  const [isEditingName, setIsEditingName] = useState(false);
  const [isEditingAge, setIsEditingAge] = useState(false);
  const [name, setName] = useState('Name');
  const [age, setAge] = useState('Age');
  const [sliderValue, setSliderValue] = useState(7);
  const [editingMetric, setEditingMetric] = useState<string | null>(null);
  const [metrics, setMetrics] = useState({
    weight: '220',
    bodyFat: '35',
    waist: '46'
  });

  const bodyImages = {
    1: bodyImage7,
    2: bodyImage6,
    3: bodyImage5,
    4: bodyImage4,
    5: bodyImage3,
    6: bodyImage2,
    7: bodyNow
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
        <Card className="p-2 pt-[25px] bg-white border-0 relative h-24">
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
              className="font-semibold text-gray-900 mb-1 text-2xl h-10 p-0 border-0 focus-visible:ring-0 w-48 bg-gray-100"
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
      <div className="flex-1 grid grid-rows-[260px_260px] gap-4 p-2">
        <Card className="bg-white px-4 pt-2 pb-1 border-0">
          <h2 className="font-semibold text-gray-900 mb-2">Now</h2>
          <div className="flex justify-between h-[200px]">
            <img 
              src={bodyNow} 
              alt="Current body shape" 
              style={{ height: '200px', width: 'auto' }}
              className="object-contain" 
            />
            <div className="flex gap-8">
              <div className="flex flex-col justify-center gap-4">
                <div className="text-left">
                  <div className="text-2xl font-bold text-black text-3xl cursor-pointer" onClick={() => setEditingMetric('weight')}>
                    {editingMetric === 'weight' ? (
                      <Input
                        value={metrics.weight}
                        onChange={(e) => setMetrics(prev => ({...prev, weight: e.target.value}))}
                        onBlur={() => setEditingMetric(null)}
                        autoFocus
                        className="w-20 h-10 p-0 text-left text-3xl font-bold text-black bg-gray-100"
                      />
                    ) : (
                      `${metrics.weight} lbs`
                    )}
                  </div>
                  <div className="text-gray-500">weight (lbs)</div>
                </div>
                <div className="text-left">
                  <div className="text-2xl font-bold text-black text-3xl cursor-pointer" onClick={() => setEditingMetric('bodyFat')}>
                    {editingMetric === 'bodyFat' ? (
                      <Input
                        value={metrics.bodyFat}
                        onChange={(e) => setMetrics(prev => ({...prev, bodyFat: e.target.value}))}
                        onBlur={() => setEditingMetric(null)}
                        autoFocus
                        className="w-20 h-10 p-0 text-left text-3xl font-bold text-black bg-gray-100"
                      />
                    ) : (
                      `${metrics.bodyFat}%`
                    )}
                  </div>
                  <div className="text-gray-500">body fat (%)</div>
                </div>
                <div className="text-left">
                  <div className="text-2xl font-bold text-black text-3xl cursor-pointer" onClick={() => setEditingMetric('waist')}>
                    {editingMetric === 'waist' ? (
                      <Input
                        value={metrics.waist}
                        onChange={(e) => setMetrics(prev => ({...prev, waist: e.target.value}))}
                        onBlur={() => setEditingMetric(null)}
                        autoFocus
                        className="w-20 h-10 p-0 text-left text-3xl font-bold text-black bg-gray-100"
                      />
                    ) : (
                      `${metrics.waist} inches`
                    )}
                  </div>
                  <div className="text-gray-500">waist (inches)</div>
                </div>
              </div>
              <div className="pl-4">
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
          </div>
        </Card>
        <Card className="bg-white px-4 pt-2 pb-1 border-0">
          <h2 className="font-semibold text-gray-900 mb-2">New</h2>
          <div className="flex justify-between h-[200px]">
            <img 
              src={bodyImages[sliderValue as keyof typeof bodyImages]} 
              alt="Target body shape"
              style={{ height: '200px', width: 'auto' }}
              className="object-contain"
            />
            <div className="flex gap-8">
              <div className="flex flex-col justify-center gap-4">
                <div className="text-left">
                  <div className="text-2xl font-bold text-black text-3xl">
                    {parseInt(metrics.weight) - ((7 - sliderValue) * 7.5)}
                  </div>
                  <div className="text-gray-500">weight (lbs)</div>
                </div>
                <div className="text-left">
                  <div className="text-2xl font-bold text-black text-3xl">
                    {parseInt(metrics.bodyFat) - ((7 - sliderValue) * 3)}
                  </div>
                  <div className="text-gray-500">body fat (%)</div>
                </div>
                <div className="text-left">
                  <div className="text-2xl font-bold text-black text-3xl">
                    {parseInt(metrics.waist) - ((7 - sliderValue) * 2)}
                  </div>
                  <div className="text-gray-500">waist (inches)</div>
                </div>
              </div>
              <div className="flex flex-col justify-center gap-4 text-blue-600">
                <div className="text-left">
                  <div className={`text-2xl font-bold text-3xl ${sliderValue === 7 ? 'text-gray-400' : 'text-blue-600'}`}>
                    {((7 - sliderValue) * 7.5).toFixed(1)}
                  </div>
                  <div className="text-gray-500">difference</div>
                </div>
                <div className="text-left">
                  <div className={`text-2xl font-bold text-3xl ${sliderValue === 7 ? 'text-gray-400' : 'text-blue-600'}`}>
                    {((7 - sliderValue) * 3).toFixed(1)}
                  </div>
                  <div className="text-gray-500">difference</div>
                </div>
                <div className="text-left">
                  <div className={`text-2xl font-bold text-3xl ${sliderValue === 7 ? 'text-gray-400' : 'text-blue-600'}`}>
                    {((7 - sliderValue) * 2).toFixed(1)}
                  </div>
                  <div className="text-gray-500">difference</div>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>
      <div className="px-4 py-0">
        <button className={`flex items-center justify-center gap-3 w-full ${sliderValue === 7 ? 'bg-gray-400' : 'bg-blue-600 hover:bg-blue-700'} text-white px-6 py-3 rounded-lg text-lg`}>
          <Save className="h-6 w-6" />
          Save Goal
        </button>
      </div>
      <div className="flex-none p-4">
        <form onSubmit={(e) => {
          e.preventDefault();
        }}>
          <div className="relative">
            <textarea
              placeholder="Chat with your coach..."
              className="w-full resize-none bg-white rounded-xl pl-4 pr-12 py-3 focus:outline-none border-0 text-gray-900 placeholder-gray-500"
              rows={1}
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