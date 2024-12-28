import * as React from "react"
import * as SliderPrimitive from "@radix-ui/react-slider"
import { cn } from "@/lib/utils"

const Slider = React.forwardRef<
  React.ElementRef<typeof SliderPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root>
>(({ className, orientation = "horizontal", ...props }, ref) => (
  <SliderPrimitive.Root
    ref={ref}
    orientation={orientation}
    className={cn(
      "relative flex touch-none select-none ml-auto",
      orientation === "vertical" ? "h-full flex-col" : "w-full flex-row",
      className
    )}
    {...props}
  >
    <SliderPrimitive.Track 
      className={cn(
        "relative grow overflow-hidden rounded-full bg-gray-200",
        orientation === "vertical" ? "w-2" : "h-2"
      )}
    >
      <SliderPrimitive.Range 
        className={cn(
          "absolute transition-colors",
          orientation === "vertical" ? "w-full" : "h-full",
          props.value?.[0] === 7 ? "bg-blue-600" : "bg-gray-400"
        )} 
      />
    </SliderPrimitive.Track>
    <SliderPrimitive.Thumb 
      className="absolute block h-5 w-5 rounded-full border-2 border-blue-600 bg-white ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 translate-x-[-50%]"
    />
  </SliderPrimitive.Root>
))

Slider.displayName = SliderPrimitive.Root.displayName

export { Slider }