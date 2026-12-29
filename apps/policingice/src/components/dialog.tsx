"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { cn } from "cn";

export const Dialog = DialogPrimitive.Root;

export const DialogTitle = DialogPrimitive.Title;

export const DialogContent = ({ className, children, ...props }: DialogPrimitive.Popup.Props) => (
  <DialogPrimitive.Portal>
    <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-black/50" />
    <DialogPrimitive.Popup
      className={cn(
        "fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-full max-w-xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg border border-border bg-background p-6",
        className,
      )}
      {...props}
    >
      <DialogPrimitive.Close
        aria-label="Close"
        className="absolute top-4 right-4 cursor-pointer text-muted-foreground hover:text-foreground"
      >
        ×
      </DialogPrimitive.Close>
      {children}
    </DialogPrimitive.Popup>
  </DialogPrimitive.Portal>
);
