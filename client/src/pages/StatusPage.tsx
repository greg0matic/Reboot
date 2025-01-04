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
          <div className="bg-white rounded-xl p-4">
            <img 
              src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAASwAAAB4CAMAAABsIG7NAAAA/1BMVEVHcEz///////////////////8AAAD///////////8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8AAAD///8xCJz8AAAAVHRSTlMAHZ4Z5BuFGg8CKQlCZkZfBQ0WBEgbOEgJLDc7JyEmNk8VHl9oPlIWVTYsVB5gRiwdK1QlZDFUYU8LXUE7QhViQiA5TlRALRZKaGJWY0xJYGQvGRvPNXO8AAAA0klEQVR4Ae3QB3YCMQxF0W94xvQOJL333nvvff87imWHZf4+yA7eeXABAAAAAAAAAAAAAAAAAAAAAPBPqFQplWpVSrVypUapVq9RqtWqlGq1GpVa7QaTWq1JrVapUqs2KFUrdWrVKqVqtVa1WqVUrdarVavUKtUa1WoNSpVqrWq1RrVSrVmt1qpWq1Uq1Vr1aq1KpVqjXq1RrVSrVa/WqFaq1apXa1UrVWvUqzWrlaq16tUa1UrVWvVqzWqlaq16tWa1UrVWvVqzWqlaq16tWa1UrVWv1qwGAAAAAAAAuG8f7xZM8b2RnQEAAAAASUVORK5CYII=" 
              alt="Progress graph"
              className="w-full h-auto mb-4"
            />
            <div className="flex justify-between">
              <div>
                <div className="text-4xl font-bold">1.6 <span className="text-base">lbs</span></div>
                <div className="text-sm text-gray-500">lost last week</div>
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