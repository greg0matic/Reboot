import { cn } from "@/lib/utils";

interface TypingIndicatorProps {
  className?: string;
}

export function TypingIndicator({ className }: TypingIndicatorProps) {
  return (
    <div className={cn("flex items-center space-x-1 p-2", className)}>
      <div className="w-2 h-2 rounded-full bg-gray-400 animate-[bounce_1s_infinite_0ms]" />
      <div className="w-2 h-2 rounded-full bg-gray-400 animate-[bounce_1s_infinite_200ms]" />
      <div className="w-2 h-2 rounded-full bg-gray-400 animate-[bounce_1s_infinite_400ms]" />
    </div>
  );
}