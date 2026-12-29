"use client";

import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { cn } from "cn";

export const Popover = PopoverPrimitive.Root;

export const PopoverTrigger = ({ className, ...props }: PopoverPrimitive.Trigger.Props) => (
  <PopoverPrimitive.Trigger
    className={cn("cursor-pointer text-muted-foreground hover:text-foreground", className)}
    {...props}
  />
);

export const PopoverContent = ({ className, ...props }: PopoverPrimitive.Popup.Props) => (
  <PopoverPrimitive.Portal>
    <PopoverPrimitive.Positioner side="bottom" align="end" sideOffset={8}>
      <PopoverPrimitive.Popup
        className={cn("z-20 w-64 rounded border border-border bg-background p-4", className)}
        {...props}
      />
    </PopoverPrimitive.Positioner>
  </PopoverPrimitive.Portal>
);
