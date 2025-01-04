import React from 'react';
import { MessageCircle } from 'lucide-react';

export default function StatusPage() {
  return (
    <div className="flex flex-col h-full bg-[#F2F6FC] [background-image:radial-gradient(#E2E7F3_1.5px,transparent_1.5px)] [background-size:16px_16px]">
      <div className="p-4">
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
        <div className="mt-8">
          <h2 className="text-[40px] mb-4 text-black text-center">Right on track!</h2>
          <div className="bg-white p-4 rounded-xl">
            <div className="text-center mb-2">Weeks 1 - 10</div>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-4xl font-bold">1.6 <span className="text-base">lbs</span></div>
                <div className="text-sm text-gray-500">lost last week</div>
              </div>
              <div>
                <svg width="200" height="100" viewBox="0 0 200 100">
                  <path d="M10,80 Q30,85 50,70 T90,60 T130,50 T170,30" fill="none" stroke="#0097FB" strokeWidth="2"/>
                  <circle cx="10" cy="80" r="3" fill="#0097FB"/>
                  <circle cx="50" cy="70" r="3" fill="#0097FB"/>
                  <circle cx="90" cy="60" r="3" fill="#0097FB"/>
                  <circle cx="130" cy="50" r="3" fill="#0097FB"/>
                  <circle cx="170" cy="30" r="3" fill="#0097FB"/>
                </svg>
              </div>
              <div className="text-right">
                <div className="text-4xl font-bold">9.4 <span className="text-base">lbs</span></div>
                <div className="text-sm text-gray-500">lost in total</div>
              </div>
            </div>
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