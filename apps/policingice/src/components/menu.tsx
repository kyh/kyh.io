"use client";

import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { cn } from "cn";

export const Menu = MenuPrimitive.Root;

export const MenuTrigger = ({ className, ...props }: MenuPrimitive.Trigger.Props) => (
  <MenuPrimitive.Trigger
    className={cn("cursor-pointer text-muted-foreground hover:text-foreground", className)}
    {...props}
  />
);

export const MenuContent = ({ className, ...props }: MenuPrimitive.Popup.Props) => (
  <MenuPrimitive.Portal>
    <MenuPrimitive.Positioner side="bottom" align="end" sideOffset={6}>
      <MenuPrimitive.Popup
        className={cn(
          "z-10 min-w-32 rounded border border-border bg-background py-1 text-sm",
          className,
        )}
        {...props}
      />
    </MenuPrimitive.Positioner>
  </MenuPrimitive.Portal>
);

export const MenuItem = ({
  variant = "default",
  className,
  ...props
}: MenuPrimitive.Item.Props & { variant?: "default" | "destructive" }) => (
  <MenuPrimitive.Item
    className={cn(
      "block w-full cursor-pointer px-3 py-1.5 text-left hover:bg-muted data-highlighted:bg-muted",
      variant === "destructive" && "text-destructive",
      className,
    )}
    {...props}
  />
);

export const MenuSeparator = ({ className, ...props }: MenuPrimitive.Separator.Props) => (
  <MenuPrimitive.Separator className={cn("my-1 border-t border-border", className)} {...props} />
);
