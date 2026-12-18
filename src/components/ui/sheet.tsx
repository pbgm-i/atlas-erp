"use client";
import * as React from "react";
import { Dialog as SheetPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

export const Sheet = SheetPrimitive.Root;
export const SheetTrigger = SheetPrimitive.Trigger;
export const SheetClose = SheetPrimitive.Close;
export const SheetTitle = SheetPrimitive.Title;

export function SheetContent({
  className,
  side = "left",
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & { side?: "left" | "right" }) {
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
      <SheetPrimitive.Content
        className={cn(
          "fixed inset-y-0 z-50 flex w-72 flex-col bg-sidebar shadow-lg data-[state=open]:animate-in data-[state=open]:duration-200",
          side === "left"
            ? "left-0 border-r data-[state=open]:slide-in-from-left"
            : "right-0 border-l data-[state=open]:slide-in-from-right",
          className,
        )}
        {...props}
      />
    </SheetPrimitive.Portal>
  );
}
