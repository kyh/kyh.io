"use client";

import { Field as FieldPrimitive } from "@base-ui/react/field";
import { cn } from "cn";

export const Field = FieldPrimitive.Root;

export const FieldLabel = ({
  size = "default",
  className,
  ...props
}: FieldPrimitive.Label.Props & { size?: "sm" | "default" }) => (
  <FieldPrimitive.Label
    className={cn(
      "mb-1 block text-muted-foreground",
      size === "sm" ? "text-xs" : "text-sm",
      className,
    )}
    {...props}
  />
);

export const FieldInput = ({
  size = "default",
  className,
  ...props
}: Omit<FieldPrimitive.Control.Props, "size"> & { size?: "sm" | "default" }) => (
  <FieldPrimitive.Control
    className={cn(
      "w-full border-b border-input bg-transparent text-sm outline-none focus:border-foreground",
      size === "sm" ? "py-1" : "py-2",
      className,
    )}
    {...props}
  />
);

export const FieldTextarea = ({
  className,
  rows,
  ...props
}: FieldPrimitive.Control.Props & { rows?: number }) => (
  <FieldPrimitive.Control
    render={<textarea rows={rows} />}
    className={cn(
      "w-full rounded border border-border bg-transparent p-2 text-sm outline-none focus:border-muted-foreground",
      className,
    )}
    {...props}
  />
);

export const FieldError = ({ className, ...props }: FieldPrimitive.Error.Props) => (
  <FieldPrimitive.Error className={cn("mt-1 text-sm text-destructive", className)} {...props} />
);
