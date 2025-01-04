import React from 'react';
import { MessageCircle } from 'lucide-react';

export default function StatusPage() {
  return (
    <div className="flex flex-col min-h-full bg-[#F2F6FC] [background-image:radial-gradient(#E2E7F3_1.5px,transparent_1.5px)] [background-size:16px_16px] overflow-hidden">
      <div className="px-4 pt-4">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="bg-black text-white w-24 h-24 rounded-full flex items-center justify-center mx-auto text-4xl font-bold mt-[30px]">
            Y
          </div>
          <h2 className="text-[40px] text-black text-center mt-2">On a roll!</h2>
        </div>

        {/* Stats Grid */}
        <div className="flex gap-2 items-start">
          {/* This Week Card */}
          <div className="flex-1 bg-blue-500 text-white px-4 pb-4 pt-2 rounded-xl">
            <div className="text-[12pt] font-semibold mb-4">This Week</div>
            <div className="text-[44pt] font-bold mb-3 text-center">75<span className="text-[28pt] font-normal">%</span></div>
            <div className="text-[12pt] mb-2 text-center">deficit tracking</div>
            <ul className="text-[12pt] flex flex-col gap-1">
              <li>• 1 day over target</li>
              <li>• No surplus days</li>
              <li>• 50% fewer snacks</li>
              <li>• No deserts</li>
              <li>• 50% less carbs</li>
            </ul>
          </div>

          {/* Right Column Stats */}
          <div className="space-y-2 w-[130px]">
            <div className="bg-black text-white p-2 rounded-lg text-center w-[130px]">
              Meals
            </div>
            <div className="bg-blue-100 px-4 pb-4 pt-2 rounded-xl w-[130px]">
              <div className="text-sm text-black">Today</div>
              <div className="text-[40pt] font-bold text-black text-center leading-none">350</div>
              <div className="text-sm text-black text-center">calories</div>
              <div className="text-sm text-black text-center">available today</div>
            </div>
            <div className="bg-black text-white p-3 rounded-lg w-[130px]">
              <div>Inspiration</div>
              <div className="text-sm">1 new, 2 unread</div>
            </div>
          </div>
        </div>

        {/* Progress Section */}
        <div className="mt-8 flex flex-col flex-1">
          <h2 className="text-[40px] mb-4 text-black text-center">Right on track!</h2>
          <div className="flex-1 bg-white rounded-xl flex flex-col">
            <img 
              src="src/assets/10 week graph mockup.png"
              alt="10 week progress graph"
              className="flex-1 w-full h-full object-contain"
            />
          </div>
        </div>

        {/* Chat Button */}
        <div className="fixed bottom-6 right-6">
          <button className="bg-black text-white px-4 py-2 rounded-full flex items-center gap-2">
            <span>Chat with your coach...</span>
            <MessageCircle className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}