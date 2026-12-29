"use client";

import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { cn } from "cn";

export const Menu = MenuPrimitive.Root;

export const MenuTrigger = MenuPrimitive.Trigger;

export const MenuContent = ({ className, ...props }: MenuPrimitive.Popup.Props) => (
  <MenuPrimitive.Portal>
    <MenuPrimitive.Positioner sideOffset={5} align="end">
      <MenuPrimitive.Popup
        className={cn(
          "bg-panel z-50 min-w-30 rounded-md border border-(--border-color) p-1 text-xs text-(--body-color)",
          className,
        )}
        {...props}
      />
    </MenuPrimitive.Positioner>
  </MenuPrimitive.Portal>
);

export const MenuItem = ({ className, ...props }: MenuPrimitive.Item.Props) => (
  <MenuPrimitive.Item
    className={cn(
      "data-highlighted:bg-background-hover flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 outline-none",
      className,
    )}
    {...props}
  />
);
