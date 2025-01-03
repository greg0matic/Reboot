import React from 'react';
import { MessageCircle } from 'lucide-react';

export default function StatusPage() {
  return (
    <div className="flex flex-col h-full bg-[#F2F6FC] [background-image:radial-gradient(#E2E7F3_1.5px,transparent_1.5px)] [background-size:16px_16px]">
      <div className="p-4 space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="bg-black text-white w-24 h-24 rounded-full flex items-center justify-center mx-auto text-4xl font-bold mt-[30px]">
            Y
          </div>
          <h2 className="text-[40px] text-black text-center">On a roll!</h2>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4">
          {/* This Week Card */}
          <div className="bg-blue-500 text-white p-4 rounded-xl">
            <div className="text-xs font-semibold mb-2">This Week</div>
            <div className="text-4xl font-bold mb-3">75%</div>
            <div className="text-xs mb-1">deficit tracking</div>
            <ul className="text-xs space-y-1">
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
          <h2 className="text-[40px] mb-4 text-black text-center">Right on track!</h2>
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